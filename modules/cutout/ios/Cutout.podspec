Pod::Spec.new do |s|
  s.name           = 'Cutout'
  s.version        = '1.0.0'
  s.summary        = 'Lifts a garment off its photo background on device.'
  s.description    = 'Lifts a garment off its photo background on device.'
  s.author         = 'Atelier'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.{h,m,mm,swift}'
end
