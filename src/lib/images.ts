import * as ImagePicker from 'expo-image-picker';
import { showAlert } from '../ui/AlertHost';

export const MAX_PHOTOS = 20;

export async function takePhoto(): Promise<string[]> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    showAlert('Camera is off for Atelier', 'Turn it on in your phone’s Settings to photograph your clothes.');
    return [];
  }
  const result = await ImagePicker.launchCameraAsync({ quality: 0.9 });
  return result.canceled ? [] : result.assets.map((asset) => asset.uri);
}

export async function choosePhotos(): Promise<string[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.9,
    allowsMultipleSelection: true,
    orderedSelection: true,
    selectionLimit: MAX_PHOTOS,
  });
  return result.canceled ? [] : result.assets.map((asset) => asset.uri);
}
