import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Image as ImageIcon, Video, X, Loader2, Send } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { useAuth, initialsOf, avatarColorFor } from "@/lib/auth";
import { createPost } from "@/lib/feed";

export function Composer() {
  const { user, profile } = useAuth();
  const [content, setContent] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () => {
      if (!user) return;
      if (!content.trim() && files.length === 0) return;
      await createPost({
        authorId: user.id,
        content,
        mediaFiles: files.length > 0 ? files : undefined,
      });
    },
    onSuccess: () => {
      setContent("");
      setFiles([]);
      qc.invalidateQueries({ queryKey: ["feed"] });
    },
  });

  if (!user) return null;
  const name = profile?.full_name || "You";

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
      <div className="flex gap-3">
        <Avatar
          initials={initialsOf(name)}
          color={avatarColorFor(user.id)}
          imageUrl={profile?.avatar_url}
        />
        <div className="flex-1">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share an update, a win, or a question…"
            rows={content ? 3 : 1}
            className="w-full resize-none rounded-xl border border-border bg-muted/50 px-4 py-2.5 text-sm outline-none transition focus:border-brand focus:bg-background"
          />
          {files.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {files.map((f, i) => (
                <div
                  key={i}
                  className="group relative overflow-hidden rounded-lg border border-border bg-muted/30"
                >
                  {f.type.startsWith("video/") ? (
                    <video
                      src={URL.createObjectURL(f)}
                      className="h-24 w-24 object-cover"
                    />
                  ) : (
                    <img
                      src={URL.createObjectURL(f)}
                      alt=""
                      className="h-24 w-24 object-cover"
                    />
                  )}
                  <button
                    onClick={() => setFiles(files.filter((_, j) => j !== i))}
                    className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 text-white opacity-0 transition group-hover:opacity-100"
                    type="button"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-brand hover:bg-muted"
          >
            <ImageIcon className="h-4 w-4" /> Photo
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-emerald-foreground hover:bg-muted"
          >
            <Video className="h-4 w-4" /> Video
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            hidden
            onChange={(e) => {
              const list = Array.from(e.target.files ?? []);
              setFiles((prev) => [...prev, ...list].slice(0, 4));
              e.target.value = "";
            }}
          />
        </div>
        <button
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || (!content.trim() && files.length === 0)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-brand px-4 py-2 text-xs font-semibold text-white shadow-soft disabled:opacity-50"
        >
          {mutation.isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Send className="h-3.5 w-3.5" />
          )}
          Post
        </button>
      </div>
      {mutation.isError && (
        <p className="mt-2 text-xs text-destructive">
          {(mutation.error as Error).message}
        </p>
      )}
    </div>
  );
}