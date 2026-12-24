import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import Cutout from '../../modules/cutout';

const MAX_SIDE = 1200;

export type Prepared = { uri: string; cutout: boolean };

export function warmUpCutout(): void {
  void Cutout?.prepare().catch(() => {});
}

async function fit(uri: string): Promise<string> {
  const original = await ImageManipulator.manipulate(uri).renderAsync();
  const longest = Math.max(original.width, original.height);
  const rendered = longest <= MAX_SIDE
    ? original
    : await ImageManipulator.manipulate(uri)
      .resize(original.width >= original.height ? { width: MAX_SIDE } : { height: MAX_SIDE })
      .renderAsync();
  return (await rendered.saveAsync({ format: SaveFormat.PNG })).uri;
}

export async function liftGarment(uri: string): Promise<string | null> {
  if (!Cutout) return null;
  try {
    return (await Cutout.lift(uri, MAX_SIDE)).uri;
  } catch {
    return null;
  }
}

export async function preparePhoto(uri: string): Promise<Prepared> {
  const lifted = await liftGarment(uri);
  return lifted ? { uri: lifted, cutout: true } : { uri: await fit(uri), cutout: false };
}

export async function storeImage(preparedUri: string, id: string): Promise<string> {
  const closetDir = new Directory(Paths.document, 'closet');
  if (!closetDir.exists) closetDir.create({ idempotent: true });
  const dest = new File(closetDir, `${id}.png`);
  if (dest.exists) dest.delete();
  await new File(preparedUri).copy(dest);
  return dest.uri;
}

const present = new Set<string>();

export function deleteStoredImage(uri: string): void {
  if (!uri.startsWith('file://')) return;
  present.delete(uri);
  try { new File(uri).delete(); } catch {}
}

export function fileExists(uri: string): boolean {
  if (!uri.startsWith('file://') || present.has(uri)) return true;
  try {
    const exists = new File(uri).exists;
    if (exists) present.add(uri);
    return exists;
  } catch {
    return false;
  }
}
