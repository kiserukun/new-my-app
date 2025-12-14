
export type RenderItemParams<T> = {
  item: T;
  index: number;
  drag: () => void;    // 長押しでドラッグ開始
  isActive: boolean;   // 現在ドラッグ中かどうか
};
