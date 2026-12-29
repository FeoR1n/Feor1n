import shore from '../../assets/tides/strand.webp';
import dance from '../../assets/tides/dance.webp';
import sky from '../../assets/tides/lighthouse.webp';
import ocean from '../../assets/tides/ocean.webp';
import whale from '../../assets/tides/humpback.webp';
import medusa from '../../assets/tides/medusa.webp';

// These short codes live on saved tickets. Keep them stable across redesigns.
export const editions = [
  { code: 'd', chapter: 'duet', visit: '看双人舞', name: '双人舞', block: 'TWO', script: 'of us',
    line: '天亮以前，再跳一支。', scene: shore, subject: dance },
  { code: 't', chapter: 'tide', visit: '去看鲸', name: '潮汐', block: 'TIDAL', script: 'Notes',
    line: '海风一吹，纸就翻回那一天。', scene: ocean, subject: whale },
  { code: 'n', chapter: 'watch', visit: '去灯塔', name: '夜航', block: 'NIGHT', script: 'Signal',
    line: '隔着海，也认得那盏灯。', scene: sky, subject: null },
  { code: 'b', chapter: 'blue', visit: '去看水母', name: '浮光', block: 'BLUE', script: 'Hour',
    line: '原来海底，也有月亮。', scene: medusa, subject: null },
];
