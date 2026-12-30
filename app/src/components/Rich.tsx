import { Fragment } from 'react';

/** Text with **bold** moves in it. */
export const Rich = ({ children }: { children: string }) => (
  <>{children.split(/\*\*([^*]+)\*\*/).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part && <Fragment key={i}>{part}</Fragment>))}</>
);
/** Several paragraphs, as the coach writes them in the chat. */
export const Paragraphs = ({ children }: { children: string }) => (
  <>
    {children.split(/\n{2,}/).map((p, i) => (
      <p key={i}>
        {p.split('\n').map((l, j) => (
          <Fragment key={j}>
            {j > 0 && <br />}
            <Rich>{l}</Rich>
          </Fragment>
        ))}
      </p>
    ))}
  </>
);
