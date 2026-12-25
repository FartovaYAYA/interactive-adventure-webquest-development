import type { FireDef, FireId } from '../types';

export const FIRE_ORDER: FireId[] = ['peace', 'hope', 'unity', 'wisdom', 'kindness', 'dream', 'rebirth'];

export const FIRES: Record<FireId, FireDef> = {
  peace: {
    name: 'Вогонь миру',
    short: 'миру',
    color: '#7fb4ff',
    where: 'Вокзал часу',
    line: 'Мир — це коли всі повертаються додому.',
    wish: 'Мир — у твій дім',
  },
  hope: {
    name: 'Вогонь надії',
    short: 'надії',
    color: '#9fe3ff',
    where: 'Обсерваторія мрій',
    line: 'Надія — дивитися вгору, коли темно.',
    wish: 'Надія — у серце',
  },
  unity: {
    name: 'Вогонь єдності',
    short: 'єдності',
    color: '#ffb067',
    where: 'Майстерня часу',
    line: 'Єдність — коли ніхто не вирішує за всіх.',
    wish: 'Єдність — поруч із рідними',
  },
  wisdom: {
    name: 'Вогонь мудрості',
    short: 'мудрості',
    color: '#a6e8b8',
    where: 'Бібліотека майбутнього',
    line: 'Мудрість — уміння читати те, чого ще нема.',
    wish: 'Мудрість — у рішення',
  },
  kindness: {
    name: 'Вогонь доброти',
    short: 'доброти',
    color: '#ff9d8a',
    where: 'Місто згаслих вогнів',
    line: 'Доброта тримає ліхтарі.',
    wish: 'Доброта — у руки',
  },
  dream: {
    name: 'Вогонь мрії',
    short: 'мрії',
    color: '#ffd66b',
    where: 'Ліс нездійснених бажань',
    line: 'Мрія, що світить іншим, не гасне.',
    wish: 'Мрія — попереду',
  },
  rebirth: {
    name: 'Вогонь відродження',
    short: 'відродження',
    color: '#fff1b8',
    where: 'Брама 2027 року',
    line: 'Відродження народжується з шести вогнів.',
    wish: 'Відродження — скрізь навколо',
  },
};
