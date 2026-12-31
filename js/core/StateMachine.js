/**
 * Global Tournament State Machine
 * Manages game transitions: BOOT -> INTRO -> START_SCREEN -> LOBBY -> PROGRAMME -> PLAYING, from the
 * second event on with a BREAK before every turn; from the start screen also TRAINING -> PLAYING and back;
 * from BOOT also CHECK, the testing office
 */
export const STATES = {
    BOOT: 'BOOT',
    CHECK: 'CHECK',
    INTRO: 'INTRO',
    START_SCREEN: 'START_SCREEN',
    JUKEBOX: 'JUKEBOX',
    TRAINING: 'TRAINING',
    LOBBY: 'LOBBY',
    PROGRAMME: 'PROGRAMME',
    BREAK: 'BREAK',
    PLAYING: 'PLAYING',
    JUDGES_SCORING: 'JUDGES_SCORING',
    SUMMARY: 'SUMMARY',
    PODIUM: 'PODIUM'
};

export default class StateMachine {
    constructor() {
        this.currentState = STATES.BOOT;
        this.handlers = {};
        /** Called with (next, previous) before the new state is entered. */
        this.onChange = null;
    }

    registerState(stateName, handlerObject) {
        this.handlers[stateName] = handlerObject;
    }

    transitionTo(newState) {
        this.onChange?.(newState, this.currentState);
        this.currentState = newState;
        
        if (this.handlers[newState] && this.handlers[newState].onEnter) {
            this.handlers[newState].onEnter();
        }
    }

    update(dt, input) {
        const handler = this.handlers[this.currentState];
        if (handler && handler.update) {
            handler.update(dt, input);
        }
    }

    render() {
        const handler = this.handlers[this.currentState];
        if (handler && handler.render) {
            handler.render();
        }
    }
}
