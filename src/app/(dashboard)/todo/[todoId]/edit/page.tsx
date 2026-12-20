import { TodoForm } from "@/components/todo/todo-form";

export const metadata = { title: "Edit Todo" };

export default async function EditTodoPage({ params }: { params: Promise<{ todoId: string }> }) {
  const { todoId } = await params;
  return <TodoForm todoId={todoId} />;
}
