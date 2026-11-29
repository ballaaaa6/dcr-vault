import {tooltip} from '../components/tooltip.js';
import {messages} from '../utils/field-tooltip-messages.js';


export function intakeTooltip(id, label, prefix = 'intake-tooltip') {
  return tooltip({id: `${prefix}-${id}`, label: `Help with ${label}`, message: messages[id]});
}
