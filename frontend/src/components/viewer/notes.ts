import type { Photo } from './PhotoPrint';

// Only an unedited exhibition print gets a line from the sample series.
// A caption saved by the couple always stands on its own.
const samples = [
  ['山间日落', '太阳沉下去以后，\n山又亮了三分钟。'],
  ['海风很轻', '船开走了，\n海面上还留着一条小路。'],
  ['回家的路口', '差一盏绿灯，\n我们就把黄昏走完了。'],
  ['十月银杏', '书合上的时候，\n十月也夹在里面。'],
  ['六月林间', '风过树梢，\n光在地上走。'],
  ['下午的咖啡', '坐了整整一下午，\n看树影爬过两只杯子。'],
  ['沙丘与风', '走到沙丘背面，\n风已经擦掉了来路。'],
  ['极光之夜', '北方的夜很长。\n灯火在水里，又亮了一遍。'],
  ['四月樱花', '船桨划开四月，\n花瓣又聚在一起。'],
  ['十二月落雪', '雪停了。\n山里还有一棵树在下雪。'],
  ['雨天车窗', '雨滴在玻璃上赛跑。\n我们押了同一颗。'],
  ['薰衣草田', '太阳落到花梢，\n风有了颜色。'],
];

const journal = new Map([
  ['first', ['快门响之前', '一共拍了七张。\n我们留下了笑场的那一张。']],
  ['rail', ['靠窗的座位', '橘子分给你一半，\n窗外的海也是。']],
  ['supper', ['晚饭', '汤还冒着热气。\n你把碗里的荷包蛋拨给我。']],
  ['cake', ['两支蜡烛', '你说，\n留一支给明年。']],
  ['walk', ['潮水来过', '回头一看，\n脚印只剩下近处的几双。']],
  ['ordinary', ['寻常日子', '衬衫晾在窗外。\n猫把下午睡得很长。']],
]);

export function journalText(photo: Photo) {
  if (photo.caption) return;
  const name = /^\/assets\/journal\/([a-z]+)\.webp$/.exec(photo.url)?.[1];
  return name ? journal.get(name) : undefined;
}

export function inscription(photo: Photo) {
  const id = /^\/gallery-samples\/sample-(\d\d)\.webp(?:\?v=\d+)?$/.exec(photo.url)?.[1];
  const entry = id && samples[Number(id) - 1];
  return entry && entry[0] === photo.caption ? entry[1] : journalText(photo)?.[1] ?? photo.caption;
}
