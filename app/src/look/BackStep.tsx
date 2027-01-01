// Невидимая метка слоя без подложки: «Назад» телефона или браузера нажимает её и закрывает слой (look/sheets.ts).
export const BackStep = ({ onBack }: { onBack: () => void }) => <button type="button" hidden data-back="" tabIndex={-1} aria-hidden="true" onClick={onBack} />;
