let latestScanImageUri: string | null = null;

export function setLatestScanImageUri(uri: string) {
  latestScanImageUri = uri;
}

export function getLatestScanImageUri() {
  return latestScanImageUri;
}

export function clearLatestScanImageUri() {
  latestScanImageUri = null;
}