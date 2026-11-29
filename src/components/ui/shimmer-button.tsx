"use client";

import { ActionButton, type ActionButtonProps } from "./action-button";

type ShimmerButtonProps = Omit<ActionButtonProps, "variant">;

export function ShimmerButton(props: ShimmerButtonProps) {
  return <ActionButton {...props} variant="shimmer" />;
}
