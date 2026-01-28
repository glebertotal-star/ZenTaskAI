
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Task, ActionType, AIResponse, TaskOrigin, CreatedTaskData, TaskStatus, PaymentData, Installment } from './types';
import { processTaskCommand, FilePart } from './services/geminiService';
import TaskItem from './components/TaskItem';

const App: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [input, setInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<{ file: File; base64: string; preview: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<{ role: 'user' | 'assistant'; text: string; hasFile?: boolean }[]>([
    { role: 'assistant', text: 'Sou seu assistente de tarefas com inteligência financeira integrada. Você pode digitar comandos ou anexar arquivos para criar fluxos completos.' }
  ]);
  const [nextId, setNextId] = useState(1);

  const historyEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    historyEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [history]);

  const addTasksBulk = useCallback((taskDataList: CreatedTaskData[], origin: TaskOrigin = 'texto') => {
    setTasks(prev => {
      let currentNextId = nextId;
      const newTasks: Task[] = taskDataList.map(data => {
        // Inicializa dados de pagamento
        const tipo = data.payment?.tipo || 'À vista';
        const totalParcelas = data.payment?.totalParcelas || 1;
        const parcelas: Installment[] = [];
        for (let i = 1; i <= totalParcelas; i++) {
          parcelas.push({ numero: i, paga: data.payment?.status === 'Pago' });
        }

        const pagamento: PaymentData = {
          status: data.payment?.status || (data.value ? 'Pendente' : 'Não aplicável'),
          tipo,
          totalParcelas,
          dataPagamento: data.payment?.dataPagamento,
          parcelas
        };

        return {
          id: currentNextId++,
          title: data.title,
          description: data.description,
          client: data.client,
          service: data.service,
          value: data.value,
          recurrence: data.recurrence,
          importance: data.importance,
          startDate: data.startDate,
          endDate: data.endDate,
          status: 'Para Fazer',
          origin,
          createdAt: new Date().toISOString(),
          pagamento
        };
      });
      setNextId(currentNextId);
      return [...prev, ...newTasks];
    });
  }, [nextId]);

  const toggleTask = useCallback((id: number) => {
    setTasks(prev => prev.map(t => 
      t.id === id ? { ...t, status: t.status === 'Concluída' ? 'Para Fazer' : 'Concluída' } : t
    ));
  }, []);

  const updateTask = useCallback((id: number, updatedFields: Partial<Task>) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, ...updatedFields } : t));
  }, []);

  const deleteTask = useCallback((id: number) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      setSelectedFile({
        file,
        base64: base64String,
        preview: URL.createObjectURL(file)
      });
    };
    reader.readAsDataURL(file);
  };

  const removeFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && !selectedFile) || isLoading) return;

    const userMsg = input.trim();
    const fileData = selectedFile;
    
    setInput('');
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    setHistory(prev => [...prev, { 
      role: 'user', 
      text: userMsg || (fileData ? `[Arquivo: ${fileData.file.name}]` : ""),
      hasFile: !!fileData 
    }]);
    setIsLoading(true);

    let filePart: FilePart | undefined;
    if (fileData) {
      filePart = {
        mimeType: fileData.file.type,
        data: fileData.base64
      };
    }

    const response: AIResponse = await processTaskCommand(userMsg, tasks, filePart);

    if (response.action === ActionType.CREATE && response.createdTasks) {
      addTasksBulk(response.createdTasks, fileData ? 'anexo' : 'texto');
    } else if (response.action === ActionType.COMPLETE && response.id) {
      toggleTask(response.id);
    } else if (response.action === ActionType.DELETE && response.id) {
      deleteTask(response.id);
    }

    setHistory(prev => [...prev, { role: 'assistant', text: response.message }]);
    setIsLoading(false);
  };

  const pendingTasks = tasks.filter(t => t.status !== 'Concluída');
  const completedTasks = tasks.filter(t => t.status === 'Concluída');

  return (
    <div className="flex flex-col h-screen max-w-6xl mx-auto px-4 py-8 md:px-6">
      <header className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">ZenTask <span className="text-indigo-600">AI</span></h1>
          <p className="text-sm text-gray-500 font-medium">Gestão de fluxos e finanças empresariais.</p>
        </div>
        <div className="flex space-x-3">
          <div className="bg-indigo-50 px-4 py-1.5 rounded-full border border-indigo-100 flex items-center shadow-sm">
            <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2"></span>
            <span className="text-xs font-bold text-indigo-700">{pendingTasks.length} Ativas</span>
          </div>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 overflow-hidden">
        
        {/* Left: Tasks Panel */}
        <section className="lg:col-span-7 flex flex-col h-full bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gray-50/30 flex items-center justify-between">
            <h2 className="font-bold text-gray-800 flex items-center text-sm uppercase tracking-wider">
              <svg className="w-5 h-5 mr-3 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              Fluxo e Finanças
            </h2>
            <span className="text-[9px] text-gray-400 font-black uppercase tracking-[0.2em]">Painel de Controle</span>
          </div>
          
          <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
            {tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-12">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6 border border-gray-100">
                  <svg className="w-10 h-10 text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
                <h3 className="text-gray-400 font-semibold text-lg">Pronto para processar</h3>
                <p className="text-gray-400 text-sm mt-2 max-w-xs mx-auto">Digite sua demanda ou anexe arquivos com orçamentos e prazos para o Zen Assistant.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {pendingTasks.length > 0 && (
                  <div className="mb-8">
                    <h3 className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] mb-4 ml-1">Ativas / Pendentes</h3>
                    {pendingTasks.map(task => (
                      <TaskItem 
                        key={task.id} 
                        task={task} 
                        onToggle={toggleTask} 
                        onDelete={deleteTask}
                        onUpdate={updateTask}
                      />
                    ))}
                  </div>
                )}
                
                {completedTasks.length > 0 && (
                  <div>
                    <h3 className="text-[10px] font-black text-gray-300 uppercase tracking-[0.2em] mb-4 ml-1">Concluídas</h3>
                    {completedTasks.map(task => (
                      <TaskItem 
                        key={task.id} 
                        task={task} 
                        onToggle={toggleTask} 
                        onDelete={deleteTask}
                        onUpdate={updateTask}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right: AI Chat Interface */}
        <section className="lg:col-span-5 flex flex-col h-full bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gray-50/30 flex items-center space-x-4">
             <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-indigo-200 shadow-lg">ZT</div>
             <div>
               <h2 className="font-bold text-gray-800 text-sm">Zen Assistant</h2>
               <div className="flex items-center">
                 <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-2"></span>
                 <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Módulo Financeiro Ativo</span>
               </div>
             </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar bg-slate-50/30">
            {history.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[90%] px-5 py-4 rounded-3xl text-sm leading-relaxed shadow-sm ${
                  msg.role === 'user' 
                    ? 'bg-indigo-600 text-white rounded-tr-none' 
                    : 'bg-white text-gray-700 rounded-tl-none border border-gray-100'
                }`}>
                  {msg.hasFile && (
                    <div className="flex items-center mb-3 p-2.5 bg-indigo-500/20 text-indigo-600 rounded-2xl text-[10px] border border-indigo-400/30 font-bold">
                      <svg className="w-3.5 h-3.5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                      </svg>
                      Extração financeira realizada
                    </div>
                  )}
                  <div className="whitespace-pre-wrap">{msg.text}</div>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white px-5 py-4 rounded-3xl rounded-tl-none border border-gray-100 flex items-center space-x-1.5 shadow-sm">
                  <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '200ms' }}></div>
                  <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '400ms' }}></div>
                </div>
              </div>
            )}
            <div ref={historyEndRef} />
          </div>

          <form onSubmit={handleCommand} className="p-5 bg-white border-t border-gray-100">
            {selectedFile && (
              <div className="mb-4 flex items-center p-3 bg-indigo-50/50 rounded-2xl border border-indigo-100 shadow-sm animate-in fade-in zoom-in-95">
                {selectedFile.file.type.startsWith('image/') ? (
                   <img src={selectedFile.preview} alt="Preview" className="w-12 h-12 object-cover rounded-xl mr-4 border border-indigo-100 shadow-sm" />
                ) : (
                  <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center mr-4">
                    <svg className="w-6 h-6 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-bold text-gray-800 truncate">{selectedFile.file.name}</p>
                  <p className="text-[9px] text-indigo-400 font-bold uppercase tracking-wider">Aguardando envio</p>
                </div>
                <button type="button" onClick={removeFile} className="p-2 text-gray-400 hover:text-red-500 transition-colors bg-white rounded-full shadow-sm border border-gray-100 ml-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            )}
            
            <div className="relative flex items-center space-x-3">
              <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*,application/pdf,text/plain" />
              <button type="button" onClick={() => fileInputRef.current?.click()} className={`p-3.5 rounded-2xl border transition-all ${selectedFile ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100' : 'bg-gray-50 border-gray-100 text-gray-400 hover:bg-gray-100 hover:text-indigo-600'}`} title="Anexar para processar">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                </svg>
              </button>
              <div className="relative flex-1">
                <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder={selectedFile ? "Comando para o anexo..." : "Ex: 'Crie tarefa: Projeto Y, valor R$5000, parcelado em 5x'"} className="w-full pl-5 pr-14 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 focus:bg-white text-sm text-gray-900 transition-all shadow-inner placeholder:text-gray-400" disabled={isLoading} />
                <button type="submit" disabled={isLoading || (!input.trim() && !selectedFile)} className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:bg-gray-200 disabled:cursor-not-allowed transition-all shadow-md shadow-indigo-100">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg>
                </button>
              </div>
            </div>
          </form>
        </section>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #f1f5f9; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #e2e8f0; }
      `}</style>
    </div>
  );
};

export default App;
