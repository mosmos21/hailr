import * as z from "zod";

import type { AskDeps } from "./ask.ts";

/** unconfirmed は手元では取り消したが、broker に届いたか分からない */
export type WithdrawOutcome = "withdrawn" | "unconfirmed";

/** 質問を取り消す先 */
export type Withdrawer = { withdraw: (id: string) => Promise<WithdrawOutcome> };

export const withdrawInput = {
  question_id: z.string().min(1).describe("The question ID that ask_human returned"),
};

export type WithdrawInput = z.infer<z.ZodObject<typeof withdrawInput>>;

export const withdrawDescription = [
  "Withdraw a question you asked with ask_human that the human has not answered yet.",
  "The question disappears from the human's list.",
  "If the human answered just before it was withdrawn, that answer may still arrive as a channel message.",
  "Use it when the question is no longer needed.",
].join(" ");

/** 取り消せたら Claude に返す文、できなければ理由を投げる */
export const withdrawQuestion = async (input: WithdrawInput, deps: Pick<AskDeps, "withdrawer">): Promise<string> => {
  const { withdrawer } = deps;
  if (!withdrawer) {
    throw new Error("cannot find the hailr socket (HOME is not set); there is nothing to withdraw");
  }
  const outcome = await withdrawer.withdraw(input.question_id);
  if (outcome === "unconfirmed") {
    return `Withdrew the question here (question ID ${input.question_id}), but hailr could not be told, so it may still be listed there. An answer may still arrive if the human answers it there.`;
  }
  return `Withdrew the question (question ID ${input.question_id}). An answer may still arrive only if the human had answered just before.`;
};
