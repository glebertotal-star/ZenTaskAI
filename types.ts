
export type TaskStatus = 'Para Fazer' | 'Em Andamento' | 'Aguardando' | 'Concluída';
export type TaskOrigin = 'texto' | 'anexo';
export type ImportanceLevel = 'baixa' | 'média' | 'alta';

export type PaymentStatus = 'Não aplicável' | 'Pendente' | 'Pago';
export type PaymentType = 'À vista' | 'Parcelado';

export interface Installment {
  numero: number;
  paga: boolean;
  data?: string;
}

export interface PaymentData {
  status: PaymentStatus;
  tipo: PaymentType;
  totalParcelas: number;
  dataPagamento?: string;
  parcelas: Installment[];
}

export interface Task {
  id: number;
  title: string;
  description?: string;
  client?: string;
  service?: string;
  value?: string;
  recurrence?: boolean;
  importance?: ImportanceLevel;
  status: TaskStatus;
  origin: TaskOrigin;
  startDate?: string;
  endDate?: string;
  createdAt: string;
  pagamento?: PaymentData;
}

export enum ActionType {
  CREATE = 'CREATE',
  LIST = 'LIST',
  COMPLETE = 'COMPLETE',
  DELETE = 'DELETE',
  UNKNOWN = 'UNKNOWN'
}

export interface CreatedTaskData {
  title: string;
  description?: string;
  client?: string;
  service?: string;
  value?: string;
  recurrence?: boolean;
  importance?: ImportanceLevel;
  startDate?: string;
  endDate?: string;
  payment?: {
    tipo?: PaymentType;
    totalParcelas?: number;
    status?: PaymentStatus;
    dataPagamento?: string;
  };
}

export interface AIResponse {
  action: ActionType;
  createdTasks?: CreatedTaskData[];
  id?: number;
  message: string;
}

export interface AppState {
  tasks: Task[];
  history: { role: 'user' | 'assistant'; text: string; hasFile?: boolean }[];
  isLoading: boolean;
}
