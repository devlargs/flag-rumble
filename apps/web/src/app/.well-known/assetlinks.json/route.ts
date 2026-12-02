// Android App Links (FR-002a): lets the app open https://<domain>/join/... links.
export const dynamic = 'force-dynamic';

export function GET() {
  const fingerprints = (process.env.ANDROID_SHA256_FINGERPRINTS ?? '')
    .split(',')
    .map((f) => f.trim())
    .filter(Boolean);
  return Response.json(
    [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: { namespace: 'android_app', package_name: 'app.flagrumble.mobile', sha256_cert_fingerprints: fingerprints },
      },
    ],
    { headers: { 'cache-control': 'public, max-age=3600' } },
  );
}
