package expo.modules.cutout

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import android.os.SystemClock
import androidx.exifinterface.media.ExifInterface
import com.google.android.gms.common.moduleinstall.InstallStatusListener
import com.google.android.gms.common.moduleinstall.ModuleInstall
import com.google.android.gms.common.moduleinstall.ModuleInstallRequest
import com.google.android.gms.common.moduleinstall.ModuleInstallStatusUpdate.InstallState
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.segmentation.subject.SubjectSegmentation
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenterOptions
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import java.io.File
import java.io.FileOutputStream
import java.util.UUID
import kotlin.math.max
import kotlin.math.min

class NoSubjectException : CodedException("ERR_NO_SUBJECT", "No clear subject was found in the photo.", null)
class ModelMissingException : CodedException("ERR_MODEL", "The cut-out model has not been downloaded yet.", null)
class UnreadableImageException : CodedException("ERR_UNREADABLE", "The photo could not be read.", null)

class WriteFailedException : CodedException("ERR_WRITE", "The cut-out could not be saved.", null)

private const val INSTALL_TIMEOUT = 30_000L

class CutoutModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val segmenter by lazy {
    SubjectSegmentation.getClient(SubjectSegmenterOptions.Builder().enableForegroundBitmap().build())
  }

  private val installing = Mutex()

  private var installed = false
  private var failedAt = -1L

  override fun definition() = ModuleDefinition {
    Name("Cutout")

    AsyncFunction("prepare") Coroutine { ->
      return@Coroutine modelReady()
    }

    AsyncFunction("lift") Coroutine { uri: String, maxSize: Int ->
      if (!modelReady()) throw ModelMissingException()
      return@Coroutine withContext(Dispatchers.Default) {
        val source = load(Uri.parse(uri), maxSize) ?: throw UnreadableImageException()
        val foreground = segmenter.process(InputImage.fromBitmap(source, 0)).await().foregroundBitmap
          ?: throw NoSubjectException()
        val trimmed = trim(foreground) ?: throw NoSubjectException()
        val out = File(context.cacheDir, "cutout-${UUID.randomUUID()}.png")
        val written = FileOutputStream(out).use { trimmed.compress(Bitmap.CompressFormat.PNG, 100, it) }
        if (!written) {
          out.delete()
          throw WriteFailedException()
        }
        mapOf("uri" to Uri.fromFile(out).toString(), "width" to trimmed.width, "height" to trimmed.height)
      }
    }
  }

  private suspend fun modelReady(): Boolean {
    val asked = SystemClock.elapsedRealtime()
    return installing.withLock {
      when {
        installed -> true
        asked <= failedAt -> false
        else -> requestModel().also { ready ->
          installed = ready
          if (!ready) failedAt = SystemClock.elapsedRealtime()
        }
      }
    }
  }

  private suspend fun requestModel(): Boolean =
    try {
      val client = ModuleInstall.getClient(context)
      client.areModulesAvailable(segmenter).await().areModulesAvailable() || install()
    } catch (error: CancellationException) {
      throw error
    } catch (error: Exception) {
      false
    }

  private suspend fun install(): Boolean {
    val client = ModuleInstall.getClient(context)
    val finished = CompletableDeferred<Boolean>()
    val listener = InstallStatusListener { update ->
      when (update.installState) {
        InstallState.STATE_COMPLETED -> finished.complete(true)
        InstallState.STATE_FAILED, InstallState.STATE_CANCELED -> finished.complete(false)
      }
    }
    try {
      val request = ModuleInstallRequest.newBuilder().addApi(segmenter).setListener(listener).build()
      if (client.installModules(request).await().areModulesAlreadyInstalled()) return true
      return withTimeoutOrNull(INSTALL_TIMEOUT) { finished.await() } ?: false
    } finally {
      client.unregisterListener(listener)
    }
  }

  private fun load(uri: Uri, maxSize: Int): Bitmap? {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null
    var sample = 1
    while (max(bounds.outWidth, bounds.outHeight) / (sample * 2) >= maxSize) sample *= 2
    val options = BitmapFactory.Options().apply {
      inSampleSize = sample
      inPreferredConfig = Bitmap.Config.ARGB_8888
    }
    val decoded = context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, options) } ?: return null
    val rotation = context.contentResolver.openInputStream(uri)?.use { ExifInterface(it).rotationDegrees } ?: 0
    val ratio = min(1f, maxSize.toFloat() / max(decoded.width, decoded.height))
    if (rotation == 0 && ratio == 1f) return decoded
    val matrix = Matrix().apply {
      postScale(ratio, ratio)
      postRotate(rotation.toFloat())
    }
    return Bitmap.createBitmap(decoded, 0, 0, decoded.width, decoded.height, matrix, true)
  }

  private fun trim(bitmap: Bitmap): Bitmap? {
    val width = bitmap.width
    val height = bitmap.height
    val pixels = IntArray(width * height)
    bitmap.getPixels(pixels, 0, width, 0, 0, width, height)
    var left = width
    var top = height
    var right = -1
    var bottom = -1
    var solid = 0
    for (y in 0 until height) for (x in 0 until width) {
      if ((pixels[y * width + x] ushr 24) > 40) {
        solid++
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
      }
    }
    if (right < left || solid < width * height / 100) return null
    left = max(0, left - 4)
    top = max(0, top - 4)
    right = min(width - 1, right + 4)
    bottom = min(height - 1, bottom + 4)
    return Bitmap.createBitmap(bitmap, left, top, right - left + 1, bottom - top + 1)
  }
}
