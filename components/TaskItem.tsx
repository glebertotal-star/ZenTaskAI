
import React, { useState, useEffect } from 'react';
import { Task, TaskStatus, ImportanceLevel, PaymentData, PaymentStatus, PaymentType, Installment } from '../types';

interface TaskItemProps {
  task: Task;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  onUpdate: (id: number, fields: Partial<Task>) => void;
}

const TaskItem: React.FC<TaskItemProps> = ({ task, onToggle, onDelete, onUpdate }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<Task>(task);
  const isCompleted = task.status === 'Concluída';

  useEffect(() => {
    setEditData(task);
  }, [task]);

  const ImportanceBadge = ({ level }: { level?: string }) => {
    if (!level) return null;
    const colors = {
      alta: 'bg-red-50 text-red-600 border-red-100',
      média: 'bg-orange-50 text-orange-600 border-orange-100',
      baixa: 'bg-blue-50 text-blue-600 border-blue-100'
    };
    return (
      <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${colors[level as keyof typeof colors]}`}>
        {level}
      </span>
    );
  };

  const StatusBadge = ({ status }: { status: TaskStatus }) => {
    const colors = {
      'Para Fazer': 'text-orange-600',
      'Em Andamento': 'text-blue-600',
      'Aguardando': 'text-purple-600',
      'Concluída': 'text-green-700'
    };
    return (
      <span className={`text-xs font-bold ${colors[status]}`}>
        {status}
      </span>
    );
  };

  const PaymentStatusBadge = ({ status }: { status: PaymentStatus }) => {
    const colors = {
      'Não aplicável': 'bg-gray-100 text-gray-500',
      'Pendente': 'bg-red-100 text-red-700',
      'Pago': 'bg-green-100 text-green-700'
    };
    return (
      <span className={`px-2 py-0.5 text-[9px] font-black uppercase rounded ${colors[status]}`}>
        {status}
      </span>
    );
  };

  const handleSave = () => {
    onUpdate(task.id, editData);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditData(task);
    setIsEditing(false);
  };

  const handleChange = (field: keyof Task, value: any) => {
    setEditData(prev => ({ ...prev, [field]: value }));
  };

  const handlePaymentChange = (field: keyof PaymentData, value: any) => {
    const currentPayment = editData.pagamento || {
      status: 'Não aplicável',
      tipo: 'À vista',
      totalParcelas: 1,
      parcelas: [{ numero: 1, paga: false }]
    };

    let newPayment = { ...currentPayment, [field]: value };

    if (field === 'tipo') {
      if (value === 'À vista') {
        newPayment.totalParcelas = 1;
        newPayment.parcelas = [{ numero: 1, paga: currentPayment.parcelas[0]?.paga || false }];
      } else {
        if (newPayment.totalParcelas < 1) newPayment.totalParcelas = 1;
      }
    }

    if (field === 'totalParcelas') {
      const num = Math.min(10, Math.max(1, value));
      newPayment.totalParcelas = num;
      const existing = [...currentPayment.parcelas];
      const nextParcelas: Installment[] = [];
      for (let i = 1; i <= num; i++) {
        const found = existing.find(p => p.numero === i);
        nextParcelas.push(found || { numero: i, paga: false });
      }
      newPayment.parcelas = nextParcelas;
    }

    if (newPayment.status !== 'Não aplicável') {
      const allPaid = newPayment.parcelas.every(p => p.paga);
      newPayment.status = allPaid ? 'Pago' : 'Pendente';
    }

    setEditData(prev => ({ ...prev, pagamento: newPayment }));
  };

  const toggleInstallment = (index: number) => {
    if (!editData.pagamento) return;
    const newParcelas = [...editData.pagamento.parcelas];
    newParcelas[index].paga = !newParcelas[index].paga;
    
    const allPaid = newParcelas.every(p => p.paga);
    const newStatus = allPaid ? 'Pago' : 'Pendente';

    setEditData(prev => ({
      ...prev,
      pagamento: {
        ...prev.pagamento!,
        parcelas: newParcelas,
        status: editData.pagamento?.status === 'Não aplicável' ? 'Não aplicável' : newStatus
      }
    }));
  };

  const isPaymentModuleActive = task.pagamento?.status !== 'Não aplicável' || !!task.value || !!task.client;

  return (
    <div className={`group mb-4 bg-white border rounded-2xl shadow-sm transition-all hover:shadow-md ${isCompleted ? 'border-green-200 bg-green-50/20' : 'border-gray-200'}`}>
      <div 
        className="flex items-center justify-between p-4 cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center space-x-4 min-w-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggle(task.id);
            }}
            className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors shrink-0 ${
              isCompleted 
                ? 'bg-green-600 border-green-600' 
                : 'border-gray-400 hover:border-indigo-500'
            }`}
          >
            {isCompleted && (
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>
          
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              {isEditing ? (
                <input 
                  autoFocus
                  className="text-sm font-bold bg-gray-100 text-gray-900 border border-indigo-300 rounded px-2 py-0.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={editData.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span className={`text-sm font-bold truncate ${isCompleted ? 'text-gray-500 line-through' : 'text-gray-900'}`}>
                  {task.title}
                </span>
              )}
              <ImportanceBadge level={task.importance} />
              {task.pagamento && task.pagamento.status !== 'Não aplicável' && (
                <PaymentStatusBadge status={task.pagamento.status} />
              )}
            </div>
            <div className="flex items-center space-x-2 text-[10px] text-gray-500 font-medium">
              <span className="text-gray-600">ID: {task.id}</span>
              <span>•</span>
              <StatusBadge status={task.status} />
              {task.client && (
                <>
                  <span>•</span>
                  <span className="text-indigo-700 font-bold">{task.client}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <div className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}>
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(task.id);
            }}
            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors opacity-0 group-hover:opacity-100"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="px-4 pb-5 pt-2 border-t border-gray-100 bg-gray-50/40 animate-in slide-in-from-top-2 duration-200">
          <div className="flex justify-end mb-4 gap-2">
            {!isEditing ? (
              <button 
                onClick={() => setIsEditing(true)}
                className="text-[10px] font-bold text-indigo-700 bg-indigo-100 px-3 py-1 rounded-full border border-indigo-200 hover:bg-indigo-200 transition-colors"
              >
                EDITAR DADOS
              </button>
            ) : (
              <>
                <button 
                  onClick={handleSave}
                  className="text-[10px] font-bold text-white bg-green-700 px-3 py-1 rounded-full border border-green-700 hover:bg-green-800 transition-colors"
                >
                  SALVAR
                </button>
                <button 
                  onClick={handleCancel}
                  className="text-[10px] font-bold text-gray-700 bg-white px-3 py-1 rounded-full border border-gray-300 hover:bg-gray-100 transition-colors"
                >
                  CANCELAR
                </button>
              </>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex flex-col">
              <label className="text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-1">Cliente</label>
              {isEditing ? (
                <input className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-indigo-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" value={editData.client || ""} onChange={(e) => handleChange('client', e.target.value)} />
              ) : (
                <div className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-gray-200 shadow-sm min-h-[2.25rem] flex items-center">{task.client || "—"}</div>
              )}
            </div>
            <div className="flex flex-col">
              <label className="text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-1">Serviço</label>
              {isEditing ? (
                <input className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-indigo-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" value={editData.service || ""} onChange={(e) => handleChange('service', e.target.value)} />
              ) : (
                <div className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-gray-200 shadow-sm min-h-[2.25rem] flex items-center">{task.service || "—"}</div>
              )}
            </div>
            <div className="flex flex-col">
              <label className="text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-1">Valor</label>
              {isEditing ? (
                <input className="text-xs text-indigo-700 font-bold bg-white p-2 rounded-lg border border-indigo-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" value={editData.value || ""} onChange={(e) => handleChange('value', e.target.value)} />
              ) : (
                <div className="text-xs text-indigo-700 font-bold bg-white p-2 rounded-lg border border-gray-200 shadow-sm min-h-[2.25rem] flex items-center">{task.value || "R$ 0,00"}</div>
              )}
            </div>
            <div className="flex flex-col">
              <label className="text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-1">Status Tarefa</label>
              {isEditing ? (
                <select className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-indigo-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 h-[2.25rem]" value={editData.status} onChange={(e) => handleChange('status', e.target.value as TaskStatus)}>
                  <option value="Para Fazer">1. Para Fazer</option>
                  <option value="Em Andamento">2. Em Andamento</option>
                  <option value="Aguardando">3. Aguardando</option>
                  <option value="Concluída">4. Concluída</option>
                </select>
              ) : (
                <div className="text-xs font-bold bg-white p-2 rounded-lg border border-gray-200 shadow-sm min-h-[2.25rem] flex items-center"><StatusBadge status={task.status} /></div>
              )}
            </div>
            <div className="flex flex-col">
              <label className="text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-1">Importância</label>
              {isEditing ? (
                <select className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-indigo-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 h-[2.25rem]" value={editData.importance || "baixa"} onChange={(e) => handleChange('importance', e.target.value as ImportanceLevel)}>
                  <option value="baixa">Baixa</option>
                  <option value="média">Média</option>
                  <option value="alta">Alta</option>
                </select>
              ) : (
                <div className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-gray-200 shadow-sm min-h-[2.25rem] flex items-center">
                  <ImportanceBadge level={task.importance} />
                </div>
              )}
            </div>
            <div className="flex flex-col">
              <label className="text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-1">Data de Início</label>
              {isEditing ? (
                <input type="date" className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-indigo-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 h-[2.25rem]" value={editData.startDate || ""} onChange={(e) => handleChange('startDate', e.target.value)} />
              ) : (
                <div className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-gray-200 shadow-sm min-h-[2.25rem] flex items-center">
                  {task.startDate ? new Date(task.startDate).toLocaleDateString('pt-BR') : "—"}
                </div>
              )}
            </div>
            <div className="flex flex-col">
              <label className="text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-1">Data de Término</label>
              {isEditing ? (
                <input type="date" className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-indigo-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 h-[2.25rem]" value={editData.endDate || ""} onChange={(e) => handleChange('endDate', e.target.value)} />
              ) : (
                <div className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-gray-200 shadow-sm min-h-[2.25rem] flex items-center">
                  {task.endDate ? new Date(task.endDate).toLocaleDateString('pt-BR') : "—"}
                </div>
              )}
            </div>
            <div className="hidden md:block"></div>
          </div>

          {isPaymentModuleActive && (
            <div className="mt-8 pt-6 border-t border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-[10px] font-black text-gray-900 uppercase tracking-widest flex items-center">
                  <svg className="w-3.5 h-3.5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Módulo de Pagamento
                </h4>
                {editData.pagamento && <PaymentStatusBadge status={editData.pagamento.status} />}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="flex flex-col">
                  <label className="text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-1">Status Pgto</label>
                  {isEditing ? (
                    <select 
                      className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-indigo-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 h-[2.25rem]"
                      value={editData.pagamento?.status || 'Não aplicável'}
                      onChange={(e) => handlePaymentChange('status', e.target.value as PaymentStatus)}
                    >
                      <option value="Não aplicável">Não aplicável</option>
                      <option value="Pendente">Pendente</option>
                      <option value="Pago">Pago</option>
                    </select>
                  ) : (
                    <div className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-gray-200 shadow-sm min-h-[2.25rem] flex items-center">
                      {task.pagamento?.status || "Não aplicável"}
                    </div>
                  )}
                </div>

                <div className="flex flex-col">
                  <label className="text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-1">Tipo</label>
                  {isEditing ? (
                    <select 
                      className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-indigo-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 h-[2.25rem]"
                      value={editData.pagamento?.tipo || 'À vista'}
                      onChange={(e) => handlePaymentChange('tipo', e.target.value as PaymentType)}
                    >
                      <option value="À vista">À vista</option>
                      <option value="Parcelado">Parcelado</option>
                    </select>
                  ) : (
                    <div className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-gray-200 shadow-sm min-h-[2.25rem] flex items-center">
                      {task.pagamento?.tipo || "À vista"}
                    </div>
                  )}
                </div>

                <div className="flex flex-col">
                  <label className="text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-1">Parcelas (1-10)</label>
                  {isEditing ? (
                    <input 
                      type="number"
                      min="1" max="10"
                      disabled={editData.pagamento?.tipo === 'À vista'}
                      className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-indigo-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 h-[2.25rem] disabled:opacity-50"
                      value={editData.pagamento?.totalParcelas || 1}
                      onChange={(e) => handlePaymentChange('totalParcelas', parseInt(e.target.value))}
                    />
                  ) : (
                    <div className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-gray-200 shadow-sm min-h-[2.25rem] flex items-center">
                      {task.pagamento?.totalParcelas || 1}x
                    </div>
                  )}
                </div>

                <div className="flex flex-col">
                  <label className="text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-1">Vencimento</label>
                  {isEditing ? (
                    <input type="date" className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-indigo-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 h-[2.25rem]" value={editData.pagamento?.dataPagamento || ""} onChange={(e) => handlePaymentChange('dataPagamento', e.target.value)} />
                  ) : (
                    <div className="text-xs text-gray-900 font-medium bg-white p-2 rounded-lg border border-gray-200 shadow-sm min-h-[2.25rem] flex items-center">
                      {task.pagamento?.dataPagamento ? new Date(task.pagamento.dataPagamento).toLocaleDateString('pt-BR') : "—"}
                    </div>
                  )}
                </div>
              </div>

              {editData.pagamento && editData.pagamento.tipo === 'Parcelado' && (
                <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-inner">
                  <h5 className="text-[9px] font-black text-gray-600 uppercase tracking-widest mb-4">Controle de Parcelas</h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {editData.pagamento.parcelas.map((p, idx) => (
                      <div key={p.numero} className="flex items-center space-x-3 bg-gray-50 p-2.5 rounded-xl border border-gray-200 shadow-sm">
                        <input 
                          type="checkbox" 
                          checked={p.paga} 
                          onChange={() => toggleInstallment(idx)}
                          className="w-4 h-4 rounded-md border-gray-400 text-indigo-700 focus:ring-indigo-500"
                        />
                        <div className="flex flex-col">
                          <span className="text-[10px] font-bold text-gray-900">Parcela {p.numero}</span>
                          <span className={`text-[9px] font-black uppercase ${p.paga ? 'text-green-700' : 'text-red-600'}`}>
                            {p.paga ? 'Em dia' : 'Pendente'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="mt-6 flex flex-col">
            <label className="text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-1">Notas Adicionais</label>
            {isEditing ? (
              <textarea className="text-xs text-gray-800 leading-relaxed bg-white p-3 rounded-xl border border-indigo-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[4rem]" value={editData.description || ""} onChange={(e) => handleChange('description', e.target.value)} />
            ) : (
              <p className="text-xs text-gray-800 leading-relaxed bg-white p-3 rounded-xl border border-gray-200 shadow-sm">{task.description || "Nenhuma nota adicional."}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskItem;
