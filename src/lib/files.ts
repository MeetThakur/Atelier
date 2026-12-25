import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import Cutout from '../../modules/cutout';
import { closetFolder } from './paths';

const MAX_SIDE = 1200;

export type Lift = { uri: string } | { missing: 'garment' | 'model' };
export type Prepared = { uri: string; cutout: boolean; waiting: boolean };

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

export async function liftGarment(uri: string): Promise<Lift> {
  if (!Cutout) return { missing: 'garment' };
  try {
    return { uri: (await Cutout.lift(uri, MAX_SIDE)).uri };
  } catch (error) {
    return { missing: (error as { code?: string }).code === 'ERR_MODEL' ? 'model' : 'garment' };
  }
}

export async function preparePhoto(uri: string, lift: boolean): Promise<Prepared> {
  const result: Lift = lift ? await liftGarment(uri) : { missing: 'model' };
  if ('uri' in result) return { uri: result.uri, cutout: true, waiting: false };
  return { uri: await fit(uri), cutout: false, waiting: result.missing === 'model' };
}

export async function storeImage(preparedUri: string, id: string): Promise<string> {
  const closetDir = closetFolder();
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
