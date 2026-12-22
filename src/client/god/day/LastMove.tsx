// The last-move card of the day (R16 to R20): God draws it for the player who went out, enters what the drawer says
// and publishes it. With paper cards the player draws at the table and God taps the card he took (S25). A Beautiful
// Mind guess lists every role in the game for any drawer (decision 3); the engine refuses a mafia role for a mafia
// drawer.
import { useState, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { byFixedOrder, CARD_DATA, cardOffer, cardsLeft, dealList, nextCard, todaysDraw, type RoleId } from '../../../engine/index.ts';
import { cardEffect, cardTodo, roleName } from '../../shared/content.ts';
import { t, Text } from '../../shared/i18n.ts';
import { Name } from '../../shared/Name.tsx';
import { CardArt } from '../../shared/ui/CardArt.tsx';
import { NarrationLine } from '../NarrationLine.tsx';
import type { PlayerId } from '../types.ts';
import type { GameGod } from '../useGod.ts';
import { playerOf, Who } from './bits.tsx';

export function LastMove({ god, slot }: { god: GameGod; slot?: HTMLElement | null }) {
  const primary = (button: ReactElement) => (slot ? createPortal(button, slot) : button);
  const { game } = god;
  const day = game.day as NonNullable<typeof game.day>;
  const drawerId = day.eliminated?.playerId;
  const draw = todaysDraw(game);
  const offer = cardOffer(game);
  const [target, setTarget] = useState<PlayerId | null>(null);
  const [role, setRole] = useState<RoleId | null>(null);
  if (!drawerId) return null;
  const drawer = playerOf(game, drawerId);
  const drawerName = <Name>{drawer.name}</Name>;
  if (!draw || !offer) {
    if (game.settings.dealing === 'manual' && nextCard(game)) {
      return (
        <section className="card-panel">
          <NarrationLine game={game} event="cardDraw" names={[drawer.name]} />
          <h3 className="setting__label card-picks__label">
            <Text k="god.card.record" params={{ name: drawerName }} />
          </h3>
          <ul className="card-picks" data-card-picker>
            {cardsLeft(game).map((id) => (
              <li key={id}>
                <button className="card-pick" type="button" data-card-pick={id} onClick={() => god.send('drawCard', { playerId: drawerId, card: id })}>
                  <CardArt id={id} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      );
    }
    return (
      <section className="card-panel">
        {nextCard(game) ? (
          <>
            <NarrationLine game={game} event="cardDraw" names={[drawer.name]} />
            {primary(
              <button className="btn btn--primary" type="button" data-action="draw-card" onClick={() => god.send('drawCard', { playerId: drawerId })}>
                {t('god.card.draw')}
              </button>,
            )}
          </>
        ) : (
          <p className="hint">{t('god.card.none')}</p>
        )}
      </section>
    );
  }
  const data = CARD_DATA[draw.card];
  const everyRole = [...new Set(dealList(game.settings, game.players.length))].sort(byFixedOrder);
  const chosenTarget = draw.choice?.target ?? target;
  const chosenRole = draw.choice?.role ?? role;
  const send = (next: { target: PlayerId; role?: RoleId }) => god.send('setCardChoice', { choice: next });
  const pickTarget = (id: PlayerId) => {
    setTarget(id);
    if (data.choice === 'target') send({ target: id });
    else if (chosenRole) send({ target: id, role: chosenRole });
  };
  const pickRole = (r: RoleId) => {
    setRole(r);
    if (chosenTarget) send({ target: chosenTarget, role: r });
  };
  const ready = data.choice === 'none' || !!draw.choice;
  return (
    <section className="card-panel" data-card-panel data-card={draw.card}>
      <CardArt id={draw.card} />
      <h3 className="card-panel__of">
        <Text k="god.card.of" params={{ name: drawerName }} />
      </h3>
      <p className="hint">{cardEffect(draw.card)}</p>
      {!draw.published && <p className="hint">{cardTodo(draw.card)}</p>}
      {data.when === 'night' && <p className="hint">{t('god.card.atNight')}</p>}
      {data.choice !== 'none' && !draw.published && (
        <>
          <h4 className="setting__label">{t('god.card.pickPlayer')}</h4>
          <ul className="day-tiles day-picks">
            {offer.targets.map((id) => (
              <li key={id}>
                <button className="seat" type="button" data-card-target={id} aria-pressed={chosenTarget === id} onClick={() => pickTarget(id)}>
                  <Who game={game} id={id} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {data.choice === 'guess' && !draw.published && (
        <>
          <h4 className="setting__label">{t('god.card.pickRole')}</h4>
          <div className="roles__grid day-roles">
            {everyRole.map((r) => (
              <button className="role" type="button" key={r} data-card-role={r} aria-pressed={chosenRole === r} onClick={() => pickRole(r)}>
                {roleName(r)}
              </button>
            ))}
          </div>
        </>
      )}
      {draw.published ? (
        <p className="card-panel__done" data-card-done>
          {t('god.card.published')}
          {data.choice === 'guess' && (
            <>
              {' '}
              {drawer.alive ? <Text k="god.card.back" params={{ name: drawerName }} /> : t('god.card.wrong')}
            </>
          )}
        </p>
      ) : (
        primary(
          <button className="btn btn--primary" type="button" data-action="publish-card" disabled={!ready} onClick={() => god.send('publishCard')}>
            {t('god.card.publish')}
          </button>,
        )
      )}
    </section>
  );
}
