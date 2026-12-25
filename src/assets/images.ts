import station from './img/station.jpg';
import forest from './img/forest.jpg';
import library from './img/library.jpg';
import city from './img/city.jpg';
import workshop from './img/workshop.jpg';
import observatory from './img/observatory.jpg';
import gate from './img/gate.jpg';
import characters from './img/characters.jpg';
import finale from './img/finale.jpg';
import secret from './img/secret.jpg';

export const IMAGES = {
  station,
  forest,
  library,
  city,
  workshop,
  observatory,
  gate,
  characters,
  finale,
  secret,
};

export type ImageKey = keyof typeof IMAGES;
