import type { ReactNode } from 'react';
import { coachImage } from '../data/coaches';
import { useCoach } from '../hooks/useUser';
import { showCoachPicker } from './CoachPicker';
import { BubbleTail } from './Icon';

/** The coach and a speech bubble at the top of the list pages. */
export function Hello({ title, children }: { title: string; children: ReactNode }) {
  const coach = useCoach();
  return (
    <div className="tk-hello">
      <button type="button" className="buddy-ava" aria-label={`Your coach is ${coach.name}. Change coach`} onClick={showCoachPicker}>
        <img alt="" src={coachImage(coach.id)} />
      </button>
      <div className="buddy-bubble">
        <BubbleTail />
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
    </div>
  );
}
