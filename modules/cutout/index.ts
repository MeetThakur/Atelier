import { requireOptionalNativeModule } from 'expo';

export type Lifted = { uri: string; width: number; height: number };

type CutoutNative = {
  prepare(): Promise<boolean>;
  lift(uri: string, maxSize: number): Promise<Lifted>;
};

export default requireOptionalNativeModule<CutoutNative>('Cutout');
