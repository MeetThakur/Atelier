import CoreImage
import ExpoModulesCore
import UIKit
import Vision

final class NoSubjectException: Exception {
  override var reason: String { "No clear subject was found in the photo." }
}

final class UnreadableImageException: Exception {
  override var reason: String { "The photo could not be read." }
}

public class CutoutModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Cutout")

    AsyncFunction("prepare") { () -> Bool in
      if #available(iOS 17.0, *) { return true }
      return false
    }

    AsyncFunction("lift") { (uri: URL, maxSize: Int) -> [String: Any] in
      guard #available(iOS 17.0, *) else { throw NoSubjectException() }
      guard let data = try? Data(contentsOf: uri), let image = UIImage(data: data) else { throw UnreadableImageException() }

      let longest = max(image.size.width, image.size.height) * image.scale
      let ratio = min(1, CGFloat(maxSize) / longest)
      let size = CGSize(width: image.size.width * image.scale * ratio, height: image.size.height * image.scale * ratio)
      let format = UIGraphicsImageRendererFormat()
      format.scale = 1
      let upright = UIGraphicsImageRenderer(size: size, format: format).image { _ in image.draw(in: CGRect(origin: .zero, size: size)) }
      guard let cgImage = upright.cgImage else { throw UnreadableImageException() }

      let request = VNGenerateForegroundInstanceMaskRequest()
      let handler = VNImageRequestHandler(cgImage: cgImage)
      try handler.perform([request])
      guard let result = request.results?.first, !result.allInstances.isEmpty else { throw NoSubjectException() }

      let buffer = try result.generateMaskedImage(ofInstances: result.allInstances, from: handler, croppedToInstancesExtent: true)
      let masked = CIImage(cvPixelBuffer: buffer)
      guard let output = CIContext().createCGImage(masked, from: masked.extent), let png = UIImage(cgImage: output).pngData() else {
        throw UnreadableImageException()
      }

      let destination = FileManager.default.temporaryDirectory.appendingPathComponent("cutout-\(UUID().uuidString).png")
      try png.write(to: destination)
      return ["uri": destination.absoluteString, "width": output.width, "height": output.height]
    }
  }
}
