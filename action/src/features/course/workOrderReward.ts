/** Preserve explicit fictional rewards; archival/reference cases need not invent one. */
export function workOrderReward(rewardRub: number | undefined): { label: string; hasReward: boolean } {
  const hasReward = typeof rewardRub === 'number' && Number.isFinite(rewardRub) && rewardRub >= 0;
  return hasReward && typeof rewardRub === 'number'
    ? { label: `+${rewardRub.toLocaleString('ru-RU')} ₽`, hasReward: true }
    : { label: 'Разбор без начисления', hasReward: false };
}
