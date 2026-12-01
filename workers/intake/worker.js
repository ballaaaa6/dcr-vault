import {WorkflowEntrypoint} from 'cloudflare:workers';
import {executeIntake} from './execution.js';
import handlers from './handlers.js';

export class IntakeExecution extends WorkflowEntrypoint {
  async run(event, step) {
    return step.do('read card group', {retries:{limit:0, delay:'1 second', backoff:'constant'}, timeout:'4 minutes'},
      () => executeIntake(this.env, event.payload));
  }
}

export default handlers;
