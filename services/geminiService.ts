
import { GoogleGenAI, Type } from "@google/genai";
import { ActionType, AIResponse, Task } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });

export interface FilePart {
  mimeType: string;
  data: string; // base64
}

export const processTaskCommand = async (
  userInput: string,
  currentTasks: Task[],
  filePart?: FilePart
): Promise<AIResponse> => {
  const model = 'gemini-flash-lite-latest';

  const taskListContext = currentTasks.length > 0 
    ? `Tasks: ${currentTasks.map(t => `#${t.id}: ${t.title} (${t.status}, Pago: ${t.pagamento?.status || 'N/A'})`).join(', ')}`
    : "No tasks.";

  const systemInstruction = `You are ZenTask AI. Extract business tasks and payment details. 
Rules: 1 task per item. New tasks default to 'Para Fazer'. 
Fields: title, client, service, value, recurrence(bool), importance(baixa/média/alta), startDate(YYYY-MM-DD), endDate(YYYY-MM-DD). 
Payment Fields: tipo ('À vista' or 'Parcelado'), totalParcelas (1-10), status ('Pendente', 'Pago', 'Não aplicável'), dataPagamento.
Confirm quantity in chat message without listing them.
Context: ${taskListContext}`;

  try {
    const parts: any[] = [{ text: userInput || "Analyze and extract tasks and payment info." }];
    
    if (filePart) {
      parts.push({
        inlineData: {
          mimeType: filePart.mimeType,
          data: filePart.data,
        },
      });
    }

    const response = await ai.models.generateContent({
      model,
      contents: { parts },
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        thinkingConfig: { thinkingBudget: 0 },
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            action: {
              type: Type.STRING,
              enum: Object.values(ActionType),
            },
            createdTasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  client: { type: Type.STRING },
                  service: { type: Type.STRING },
                  value: { type: Type.STRING },
                  recurrence: { type: Type.BOOLEAN },
                  importance: { type: Type.STRING, enum: ['baixa', 'média', 'alta'] },
                  startDate: { type: Type.STRING },
                  endDate: { type: Type.STRING },
                  payment: {
                    type: Type.OBJECT,
                    properties: {
                      tipo: { type: Type.STRING, enum: ['À vista', 'Parcelado'] },
                      totalParcelas: { type: Type.NUMBER },
                      status: { type: Type.STRING, enum: ['Não aplicável', 'Pendente', 'Pago'] },
                      dataPagamento: { type: Type.STRING }
                    }
                  }
                },
                required: ["title"]
              }
            },
            id: { type: Type.NUMBER },
            message: { type: Type.STRING },
          },
          required: ["action", "message"],
        },
      },
    });

    return JSON.parse(response.text || "{}") as AIResponse;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      action: ActionType.UNKNOWN,
      message: "Erro no sistema. Por favor, tente novamente.",
    };
  }
};
