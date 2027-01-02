import Dice from './Dice';
import Measurements from './Measurements';
import Scores from './Scores';

export default function Example({ number, motion }) {
  if (number <= 2) return <Dice tail={number === 2} motion={motion} />;
  if (number === 4 || number === 7) return <Scores key={number} fit={number === 7} motion={motion} />;
  return <Measurements key={number} chapter={number} motion={motion} />;
}
