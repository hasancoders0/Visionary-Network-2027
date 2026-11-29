"use client";

import { ActionButton, type ActionButtonProps } from "./action-button";

type LiquidButtonProps = Omit<ActionButtonProps, "variant">;

export function LiquidButton(props: LiquidButtonProps) {
  return <ActionButton {...props} variant="liquid" />;
}
