export function shouldFollowChat({ initial, nearBottom, ownMessage }: { initial: boolean; nearBottom: boolean; ownMessage: boolean }) {
  return initial || nearBottom || ownMessage;
}