// Universal Links for iPhone (FR-002a). Served as JSON with no redirect and no extension.
export const dynamic = 'force-dynamic';

export function GET() {
  const teamId = process.env.APPLE_TEAM_ID?.trim();
  const appIDs = teamId ? [`${teamId}.app.flagrumble.mobile`] : [];
  return Response.json(
    {
      applinks: {
        details: [{ appIDs, components: [{ '/': '/join/*' }, { '/': '/account/confirmed' }, { '/': '/account/reset' }] }],
      },
    },
    { headers: { 'cache-control': 'public, max-age=3600' } },
  );
}
