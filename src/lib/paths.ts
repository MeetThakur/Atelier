import { Directory, Paths } from 'expo-file-system';

const STORED = /^file:\/\/.*\/closet\/([^/]+)$/;

export const rebase = (uri: string, folder: string): string => {
  const name = STORED.exec(uri)?.[1];
  return name ? `${folder.replace(/\/+$/, '')}/${name}` : uri;
};

export const closetFolder = (): Directory => new Directory(Paths.document, 'closet');
