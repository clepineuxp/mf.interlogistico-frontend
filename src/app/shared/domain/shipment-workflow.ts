export type ShipmentWorkflowStep = 'registration' | 'waybill' | 'invoice' | 'finish';

export interface WorkflowStep {
  readonly id: string;
  readonly label: string;
  readonly complete: boolean;
  readonly disabled: boolean;
}

export const SHIPMENT_WORKFLOW_LABELS: Readonly<Record<ShipmentWorkflowStep, string>> = {
  registration: 'Registrar envío',
  waybill: 'Guía / Remesa',
  invoice: 'Factura',
  finish: 'Finalizar',
};

export function shipmentWorkflowSteps(
  registered: boolean,
  visited: readonly ShipmentWorkflowStep[] = [],
): readonly WorkflowStep[] {
  return (Object.keys(SHIPMENT_WORKFLOW_LABELS) as ShipmentWorkflowStep[]).map(
    (id: ShipmentWorkflowStep): WorkflowStep => ({
      id,
      label: SHIPMENT_WORKFLOW_LABELS[id],
      complete: registered && (id === 'registration' || visited.includes(id)),
      disabled: id !== 'registration' && !registered,
    }),
  );
}

export function isShipmentWorkflowStep(value: string): value is ShipmentWorkflowStep {
  return Object.hasOwn(SHIPMENT_WORKFLOW_LABELS, value);
}
