// A seat in this room is necessary for every action.
permit(principal, action == Action::"seal", resource)
when { context.member && !context.sealed && !context.open };

permit(principal, action == Action::"light", resource)
when { context.member && context.ready && !context.lit && !context.open };

permit(principal, action == Action::"readMemories", resource)
when { context.member && context.open };

permit(principal, action == Action::"readWishes", resource)
when { context.member && context.open && context.anniversary };

permit(principal, action == Action::"delete", resource)
when { context.member && context.host };

// A host can only release empty seats before the challenge.
permit(principal, action == Action::"closeSeats", resource)
when { context.member && context.host && context.vacancies && !context.ready && !context.open };
