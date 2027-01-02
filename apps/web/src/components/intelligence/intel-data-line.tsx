export function IntelDataLine({ generatedAt, activeRoles }: { generatedAt: string; activeRoles: number }) {
  return (
    <p className="text-sm text-muted">
      Data as of {generatedAt} · {activeRoles.toLocaleString('en-US')} active roles · Pay and skills from listing text only
    </p>
  );
}