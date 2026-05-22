import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Lock,
  Plus,
  Trash2,
  Edit2,
  RefreshCw,
  Upload,
  X,
  Check,
  Link,
  Download,
} from "lucide-react";
import { api } from "../lib/api.js";
import { formatNumber, formatDate, platformLabel } from "../lib/utils.js";
import type {
  Ambassador,
  Post,
  OfficialPost,
  FeatureRelease,
  CommunityChannel,
  LeaderboardSettings,
  UtmLink,
  UtmDaily,
  UtmSyncResult,
  UtmConfig,
} from "@workspace/api-zod";

interface AmbassadorWithStats extends Ambassador {
  totalEngagement: number;
  postsCount: number;
}

// ---------- Auth ----------
function useAdminPassword() {
  const stored = sessionStorage.getItem("admin_password") ?? "";
  const [pw, setPw] = useState(stored);

  const save = (password: string) => {
    sessionStorage.setItem("admin_password", password);
    setPw(password);
  };

  return { pw, save };
}

function LoginGate({ onLogin }: { onLogin: (pw: string) => void }) {
  const [input, setInput] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/api/admin/login", { password: input });
      onLogin(input);
    } catch {
      setError("Invalid password.");
    }
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div
            className="w-12 h-12 rounded-xl mx-auto mb-4 flex items-center justify-center"
            style={{ backgroundColor: "#E2E7FF" }}
          >
            <Lock className="w-6 h-6 text-[#7890FF]" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Access</h1>
          <p className="text-sm text-gray-500 mt-1">Enter the admin password to continue.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Password"
            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#7890FF]"
            autoFocus
          />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            type="submit"
            className="w-full py-3 rounded-xl text-sm font-semibold text-white transition-colors"
            style={{ backgroundColor: "#7890FF" }}
          >
            Sign in
          </button>
        </form>
      </div>
    </div>
  );
}

// ---------- UI primitives ----------
function Btn({
  children,
  onClick,
  variant = "primary",
  size = "md",
  disabled,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md";
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const base =
    "inline-flex items-center gap-1.5 font-medium rounded-lg transition-colors disabled:opacity-50";
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2 text-sm" };
  const variants = {
    primary: "bg-[#7890FF] text-white hover:bg-[#5a72e0]",
    secondary: "border border-gray-200 text-gray-700 hover:bg-gray-50",
    danger: "border border-red-200 text-red-600 hover:bg-red-50",
    ghost: "text-gray-500 hover:text-gray-900 hover:bg-gray-50",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${sizes[size]} ${variants[variant]}`}
    >
      {children}
    </button>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string | number | null | undefined;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
      <input
        type={type}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#7890FF]"
      />
    </div>
  );
}

function Textarea({
  label,
  value,
  onChange,
  rows = 3,
}: {
  label: string;
  value: string | null | undefined;
  onChange: (v: string) => void;
  rows?: number;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
      <textarea
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#7890FF] resize-none"
      />
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#7890FF]"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

// ---------- Tab: Ambassadors ----------
function AmbassadorsTab({ pw }: { pw: string }) {
  const qc = useQueryClient();
  const { data: ambassadors } = useQuery<AmbassadorWithStats[]>({
    queryKey: ["admin-ambassadors"],
    queryFn: () => api.get("/api/admin/ambassadors", pw),
  });

  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<Record<string, string | number | null>>({});
  const [creating, setCreating] = useState(false);

  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-ambassadors"] });

  const setField = (k: string, v: string | number | null) =>
    setForm((f) => ({ ...f, [k]: v }));

  const startCreate = () => {
    setCreating(true);
    setEditId(null);
    setForm({ name: "", handle: "", country: "", bio: "", followers: "" });
  };

  const startEdit = (a: AmbassadorWithStats) => {
    setEditId(a.id);
    setCreating(false);
    setForm({
      name: a.name,
      handle: a.handle,
      country: a.country ?? "",
      bio: a.bio ?? "",
      followers: a.followers ?? "",
      affiliatedAmbassadors: a.affiliatedAmbassadors ?? "",
      invitedUsers: a.invitedUsers ?? "",
      avatarUrl: a.avatarUrl ?? "",
    });
  };

  const save = async () => {
    const payload = {
      name: form.name as string,
      handle: form.handle as string,
      country: (form.country as string) || null,
      bio: (form.bio as string) || null,
      followers: form.followers ? parseInt(form.followers as string) : null,
      affiliatedAmbassadors: form.affiliatedAmbassadors
        ? parseInt(form.affiliatedAmbassadors as string)
        : null,
      invitedUsers: form.invitedUsers
        ? parseInt(form.invitedUsers as string)
        : null,
      avatarUrl: (form.avatarUrl as string) || null,
    };

    if (creating) {
      await api.post("/api/admin/ambassadors", payload, pw);
    } else {
      await api.put(`/api/admin/ambassadors/${editId}`, payload, pw);
    }
    setCreating(false);
    setEditId(null);
    refresh();
  };

  const del = async (id: number) => {
    if (!confirm("Delete this ambassador and all their data?")) return;
    await api.delete(`/api/admin/ambassadors/${id}`, pw);
    refresh();
  };

  const isFormOpen = creating || editId !== null;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-gray-900">Ambassadors</h2>
        <Btn onClick={startCreate} size="sm">
          <Plus className="w-3.5 h-3.5" />
          Add
        </Btn>
      </div>

      {isFormOpen && (
        <div className="border border-[#BCC8FF] rounded-xl p-6 mb-6 bg-[#E2E7FF]/20">
          <h3 className="font-semibold text-gray-900 mb-4 text-sm">
            {creating ? "New Ambassador" : "Edit Ambassador"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Name" value={form.name as string} onChange={(v) => setField("name", v)} />
            <Input label="Handle" value={form.handle as string} onChange={(v) => setField("handle", v)} placeholder="@handle" />
            <Input label="Country" value={form.country as string} onChange={(v) => setField("country", v)} />
            <Input label="Followers" type="number" value={form.followers as number} onChange={(v) => setField("followers", v)} />
            <Input label="Affiliated Ambassadors" type="number" value={form.affiliatedAmbassadors as number} onChange={(v) => setField("affiliatedAmbassadors", v)} />
            <Input label="Invited Users" type="number" value={form.invitedUsers as number} onChange={(v) => setField("invitedUsers", v)} />
            <div className="sm:col-span-2">
              <Textarea label="Bio" value={form.bio as string} onChange={(v) => setField("bio", v)} />
            </div>
            <div className="sm:col-span-2">
              <AvatarUpload
                pw={pw}
                currentUrl={(form.avatarUrl as string) ?? null}
                onUploaded={(url) => setField("avatarUrl", url)}
              />
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <Btn onClick={save}>
              <Check className="w-3.5 h-3.5" />
              Save
            </Btn>
            <Btn variant="secondary" onClick={() => { setCreating(false); setEditId(null); }}>
              <X className="w-3.5 h-3.5" />
              Cancel
            </Btn>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {ambassadors?.map((a) => (
          <div
            key={a.id}
            className="flex items-center gap-4 border border-gray-100 rounded-xl px-4 py-3"
          >
            {a.avatarUrl ? (
              <img src={a.avatarUrl} alt={a.name} className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#E2E7FF] flex-shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <div className="font-medium text-gray-900 text-sm">{a.name}</div>
              <div className="text-xs text-gray-500">@{a.handle} · {a.country ?? "—"}</div>
            </div>
            <div className="text-xs text-gray-500 hidden sm:block">
              {formatNumber(a.followers)} followers
            </div>
            <div className="flex gap-1">
              <Btn size="sm" variant="ghost" onClick={() => startEdit(a)}>
                <Edit2 className="w-3.5 h-3.5" />
              </Btn>
              <Btn size="sm" variant="danger" onClick={() => del(a.id)}>
                <Trash2 className="w-3.5 h-3.5" />
              </Btn>
            </div>
          </div>
        ))}
        {(!ambassadors || ambassadors.length === 0) && (
          <p className="text-sm text-gray-400 py-4">No ambassadors yet.</p>
        )}
      </div>
    </div>
  );
}

// Avatar upload helper
function AvatarUpload({
  pw,
  currentUrl,
  onUploaded,
}: {
  pw: string;
  currentUrl: string | null;
  onUploaded: (url: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(currentUrl);

  const handleFile = async (file: File) => {
    setUploading(true);
    try {
      const { uploadUrl, publicUrl } = await api.post<{
        uploadUrl: string;
        publicUrl: string;
        objectPath: string;
      }>(
        "/api/admin/storage/uploads/request-url",
        { filename: file.name, contentType: file.type },
        pw
      );
      await fetch(uploadUrl, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });
      setPreview(publicUrl);
      onUploaded(publicUrl);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-2">Avatar</label>
      <div className="flex items-center gap-3">
        {preview ? (
          <img src={preview} alt="avatar" className="w-12 h-12 rounded-full object-cover" />
        ) : (
          <div className="w-12 h-12 rounded-full bg-[#E2E7FF]" />
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />
        <Btn
          size="sm"
          variant="secondary"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          <Upload className="w-3.5 h-3.5" />
          {uploading ? "Uploading..." : "Upload image"}
        </Btn>
        <p className="text-xs text-gray-400">Or paste URL below</p>
      </div>
      <div className="mt-2">
        <input
          type="text"
          value={preview ?? ""}
          onChange={(e) => { setPreview(e.target.value); onUploaded(e.target.value); }}
          placeholder="https://..."
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#7890FF]"
        />
      </div>
    </div>
  );
}

// ---------- Tab: Content Stream ----------
function ContentTab({ pw }: { pw: string }) {
  const qc = useQueryClient();
  const { data: posts } = useQuery<Post[]>({
    queryKey: ["admin-posts"],
    queryFn: () => api.get("/api/admin/posts", pw),
  });
  const { data: ambassadors } = useQuery<Ambassador[]>({
    queryKey: ["admin-ambassadors"],
    queryFn: () => api.get("/api/admin/ambassadors", pw),
  });

  const [creating, setCreating] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<Record<string, string | number | null>>({
    platform: "twitter",
    ambassadorId: "",
    url: "",
    content: "",
    likes: "",
    comments: "",
    shares: "",
    views: "",
  });
  const [fetching, setFetching] = useState(false);

  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-posts"] });

  const setField = (k: string, v: string | number | null) =>
    setForm((f) => ({ ...f, [k]: v }));

  const startCreate = () => {
    setCreating(true);
    setEditId(null);
    setForm({ platform: "twitter", ambassadorId: "", url: "", content: "", likes: "", comments: "", shares: "", views: "" });
  };

  const startEdit = (p: Post) => {
    setEditId(p.id);
    setCreating(false);
    setForm({
      platform: p.platform,
      ambassadorId: p.ambassadorId,
      url: p.url ?? "",
      content: p.content ?? "",
      likes: p.likes ?? "",
      comments: p.comments ?? "",
      shares: p.shares ?? "",
      views: p.views ?? "",
    });
  };

  const fetchTweet = async () => {
    const url = form.url as string;
    if (!url) return;
    setFetching(true);
    try {
      const data = await api.get<{ content: string; authorHandle: string | null; authorName: string | null }>(
        `/api/admin/posts/fetch-tweet?url=${encodeURIComponent(url)}`,
        pw
      );
      setField("content", data.content);
      if (data.authorHandle) {
        const amb = ambassadors?.find(
          (a) => a.handle.toLowerCase() === data.authorHandle!.toLowerCase()
        );
        if (amb) setField("ambassadorId", amb.id);
      }
    } catch {
      alert("Could not fetch tweet. Check the URL.");
    } finally {
      setFetching(false);
    }
  };

  const save = async () => {
    const payload = {
      ambassadorId: parseInt(form.ambassadorId as string),
      platform: form.platform as string,
      url: (form.url as string) || null,
      content: (form.content as string) || null,
      likes: form.likes !== "" ? parseInt(form.likes as string) : null,
      comments: form.comments !== "" ? parseInt(form.comments as string) : null,
      shares: form.shares !== "" ? parseInt(form.shares as string) : null,
      views: form.views !== "" ? parseInt(form.views as string) : null,
    };
    if (creating) {
      await api.post("/api/admin/posts", payload, pw);
    } else {
      await api.put(`/api/admin/posts/${editId}`, payload, pw);
    }
    setCreating(false);
    setEditId(null);
    refresh();
  };

  const del = async (id: number) => {
    await api.delete(`/api/admin/posts/${id}`, pw);
    refresh();
  };

  const resetAll = async () => {
    if (!confirm("Delete ALL posts? This cannot be undone.")) return;
    await api.delete("/api/admin/posts", pw);
    refresh();
  };

  const ambMap = new Map(ambassadors?.map((a) => [a.id, a]) ?? []);
  const isFormOpen = creating || editId !== null;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-gray-900">Content Stream</h2>
        <div className="flex gap-2">
          <Btn size="sm" variant="danger" onClick={resetAll}>
            <Trash2 className="w-3.5 h-3.5" />
            Reset all
          </Btn>
          <Btn size="sm" onClick={startCreate}>
            <Plus className="w-3.5 h-3.5" />
            Add post
          </Btn>
        </div>
      </div>

      {isFormOpen && (
        <div className="border border-[#BCC8FF] rounded-xl p-6 mb-6 bg-[#E2E7FF]/20">
          <h3 className="font-semibold text-gray-900 mb-4 text-sm">
            {creating ? "New Post" : "Edit Post"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Platform"
              value={form.platform as string}
              onChange={(v) => setField("platform", v)}
              options={[
                { value: "twitter", label: "X (Twitter)" },
                { value: "instagram", label: "Instagram" },
                { value: "youtube", label: "YouTube" },
                { value: "tiktok", label: "TikTok" },
              ]}
            />
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Ambassador</label>
              <select
                value={form.ambassadorId as string}
                onChange={(e) => setField("ambassadorId", e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#7890FF]"
              >
                <option value="">Select ambassador</option>
                {ambassadors?.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-500 mb-1">URL</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={(form.url as string) ?? ""}
                  onChange={(e) => setField("url", e.target.value)}
                  placeholder="https://twitter.com/..."
                  className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#7890FF]"
                />
                {(form.platform as string) === "twitter" && (
                  <Btn size="sm" variant="secondary" onClick={fetchTweet} disabled={fetching}>
                    <Download className="w-3.5 h-3.5" />
                    {fetching ? "Fetching..." : "Fetch from X"}
                  </Btn>
                )}
              </div>
            </div>
            <div className="sm:col-span-2">
              <Textarea label="Content" value={form.content as string} onChange={(v) => setField("content", v)} />
            </div>
            <Input label="Likes" type="number" value={form.likes as number} onChange={(v) => setField("likes", v)} />
            <Input label="Comments" type="number" value={form.comments as number} onChange={(v) => setField("comments", v)} />
            <Input label="Shares" type="number" value={form.shares as number} onChange={(v) => setField("shares", v)} />
            <Input label="Views" type="number" value={form.views as number} onChange={(v) => setField("views", v)} />
          </div>
          <div className="flex gap-2 mt-4">
            <Btn onClick={save}>
              <Check className="w-3.5 h-3.5" />
              Save
            </Btn>
            <Btn variant="secondary" onClick={() => { setCreating(false); setEditId(null); }}>
              <X className="w-3.5 h-3.5" />
              Cancel
            </Btn>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {posts?.map((p) => {
          const amb = ambMap.get(p.ambassadorId);
          return (
            <div key={p.id} className="flex items-center gap-3 border border-gray-100 rounded-xl px-4 py-3">
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded-full text-white flex-shrink-0"
                style={{ backgroundColor: { twitter: "#1DA1F2", instagram: "#E1306C", youtube: "#FF0000", tiktok: "#010101" }[p.platform] ?? "#7890FF" }}
              >
                {platformLabel(p.platform)}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-gray-900 truncate">{p.content ?? p.url ?? "—"}</div>
                <div className="text-xs text-gray-500">{amb?.name ?? "Unknown"} · {formatDate(p.postedAt)}</div>
              </div>
              <div className="flex gap-1">
                <Btn size="sm" variant="ghost" onClick={() => startEdit(p)}>
                  <Edit2 className="w-3.5 h-3.5" />
                </Btn>
                <Btn size="sm" variant="danger" onClick={() => del(p.id)}>
                  <Trash2 className="w-3.5 h-3.5" />
                </Btn>
              </div>
            </div>
          );
        })}
        {(!posts || posts.length === 0) && (
          <p className="text-sm text-gray-400 py-4">No posts yet.</p>
        )}
      </div>
    </div>
  );
}

// ---------- Tab: Official Posts ----------
function OfficialPostsTab({ pw }: { pw: string }) {
  const qc = useQueryClient();
  const { data: posts } = useQuery<OfficialPost[]>({
    queryKey: ["admin-official-posts"],
    queryFn: () => api.get("/api/admin/official-posts", pw),
  });

  const [creating, setCreating] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<Record<string, string | number | null>>({
    platform: "twitter", accountHandle: "", url: "", content: "", likes: "", comments: "", shares: "", views: "",
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-official-posts"] });
  const setField = (k: string, v: string | number | null) => setForm((f) => ({ ...f, [k]: v }));

  const startCreate = () => {
    setCreating(true);
    setEditId(null);
    setForm({ platform: "twitter", accountHandle: "", url: "", content: "", likes: "", comments: "", shares: "", views: "" });
  };

  const startEdit = (p: OfficialPost) => {
    setEditId(p.id);
    setCreating(false);
    setForm({ platform: p.platform, accountHandle: p.accountHandle, url: p.url ?? "", content: p.content ?? "", likes: p.likes ?? "", comments: p.comments ?? "", shares: p.shares ?? "", views: p.views ?? "" });
  };

  const save = async () => {
    const payload = {
      accountHandle: form.accountHandle as string,
      platform: form.platform as string,
      url: (form.url as string) || null,
      content: (form.content as string) || null,
      likes: form.likes !== "" ? parseInt(form.likes as string) : null,
      comments: form.comments !== "" ? parseInt(form.comments as string) : null,
      shares: form.shares !== "" ? parseInt(form.shares as string) : null,
      views: form.views !== "" ? parseInt(form.views as string) : null,
    };
    if (creating) {
      await api.post("/api/admin/official-posts", payload, pw);
    } else {
      await api.put(`/api/admin/official-posts/${editId}`, payload, pw);
    }
    setCreating(false);
    setEditId(null);
    refresh();
  };

  const del = async (id: number) => {
    await api.delete(`/api/admin/official-posts/${id}`, pw);
    refresh();
  };

  const isFormOpen = creating || editId !== null;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-gray-900">Official Posts</h2>
        <Btn size="sm" onClick={startCreate}><Plus className="w-3.5 h-3.5" />Add</Btn>
      </div>

      {isFormOpen && (
        <div className="border border-[#BCC8FF] rounded-xl p-6 mb-6 bg-[#E2E7FF]/20">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select label="Platform" value={form.platform as string} onChange={(v) => setField("platform", v)} options={[{ value: "twitter", label: "X" }, { value: "instagram", label: "Instagram" }, { value: "youtube", label: "YouTube" }, { value: "tiktok", label: "TikTok" }]} />
            <Input label="Account Handle" value={form.accountHandle as string} onChange={(v) => setField("accountHandle", v)} placeholder="@nortonneoai" />
            <div className="sm:col-span-2"><Input label="URL" value={form.url as string} onChange={(v) => setField("url", v)} /></div>
            <div className="sm:col-span-2"><Textarea label="Content" value={form.content as string} onChange={(v) => setField("content", v)} /></div>
            <Input label="Likes" type="number" value={form.likes as number} onChange={(v) => setField("likes", v)} />
            <Input label="Comments" type="number" value={form.comments as number} onChange={(v) => setField("comments", v)} />
            <Input label="Shares" type="number" value={form.shares as number} onChange={(v) => setField("shares", v)} />
            <Input label="Views" type="number" value={form.views as number} onChange={(v) => setField("views", v)} />
          </div>
          <div className="flex gap-2 mt-4">
            <Btn onClick={save}><Check className="w-3.5 h-3.5" />Save</Btn>
            <Btn variant="secondary" onClick={() => { setCreating(false); setEditId(null); }}><X className="w-3.5 h-3.5" />Cancel</Btn>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {posts?.map((p) => (
          <div key={p.id} className="flex items-center gap-3 border border-gray-100 rounded-xl px-4 py-3">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: { twitter: "#1DA1F2", instagram: "#E1306C", youtube: "#FF0000", tiktok: "#010101" }[p.platform] ?? "#7890FF" }}>
              {platformLabel(p.platform)}
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-sm text-gray-900 truncate">{p.content ?? p.url ?? "—"}</div>
              <div className="text-xs text-gray-500">@{p.accountHandle} · {formatDate(p.postedAt)}</div>
            </div>
            <div className="flex gap-1">
              <Btn size="sm" variant="ghost" onClick={() => startEdit(p)}><Edit2 className="w-3.5 h-3.5" /></Btn>
              <Btn size="sm" variant="danger" onClick={() => del(p.id)}><Trash2 className="w-3.5 h-3.5" /></Btn>
            </div>
          </div>
        ))}
        {(!posts || posts.length === 0) && <p className="text-sm text-gray-400 py-4">No official posts yet.</p>}
      </div>
    </div>
  );
}

// ---------- Tab: Updates ----------
function UpdatesTab({ pw }: { pw: string }) {
  const qc = useQueryClient();
  const { data: features } = useQuery<FeatureRelease[]>({
    queryKey: ["admin-features"],
    queryFn: () => api.get("/api/admin/features", pw),
  });

  const [creating, setCreating] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ title: "", description: "", version: "" });

  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-features"] });

  const save = async () => {
    const payload = { title: form.title, description: form.description || null, version: form.version || null };
    if (creating) {
      await api.post("/api/admin/features", payload, pw);
    } else {
      await api.put(`/api/admin/features/${editId}`, payload, pw);
    }
    setCreating(false);
    setEditId(null);
    refresh();
  };

  const startCreate = () => { setCreating(true); setEditId(null); setForm({ title: "", description: "", version: "" }); };

  const startEdit = (f: FeatureRelease) => {
    setEditId(f.id);
    setCreating(false);
    setForm({ title: f.title, description: f.description ?? "", version: f.version ?? "" });
  };

  const del = async (id: number) => {
    await api.delete(`/api/admin/features/${id}`, pw);
    refresh();
  };

  const isFormOpen = creating || editId !== null;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-gray-900">Updates / Changelog</h2>
        <Btn size="sm" onClick={startCreate}><Plus className="w-3.5 h-3.5" />Add</Btn>
      </div>

      {isFormOpen && (
        <div className="border border-[#BCC8FF] rounded-xl p-6 mb-6 bg-[#E2E7FF]/20">
          <div className="space-y-4">
            <Input label="Title" value={form.title} onChange={(v) => setForm((f) => ({ ...f, title: v }))} />
            <Input label="Version" value={form.version} onChange={(v) => setForm((f) => ({ ...f, version: v }))} placeholder="v1.2.3" />
            <Textarea label="Description" value={form.description} onChange={(v) => setForm((f) => ({ ...f, description: v }))} rows={4} />
          </div>
          <div className="flex gap-2 mt-4">
            <Btn onClick={save}><Check className="w-3.5 h-3.5" />Save</Btn>
            <Btn variant="secondary" onClick={() => { setCreating(false); setEditId(null); }}><X className="w-3.5 h-3.5" />Cancel</Btn>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {features?.map((f) => (
          <div key={f.id} className="flex items-start gap-3 border border-gray-100 rounded-xl px-4 py-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium text-gray-900 text-sm">{f.title}</span>
                {f.version && <span className="text-xs text-[#7890FF] bg-[#E2E7FF] px-2 py-0.5 rounded-full">{f.version}</span>}
              </div>
              {f.description && <p className="text-xs text-gray-500 mt-1 line-clamp-2">{f.description}</p>}
              <div className="text-xs text-gray-400 mt-1">{formatDate(f.releasedAt)}</div>
            </div>
            <div className="flex gap-1">
              <Btn size="sm" variant="ghost" onClick={() => startEdit(f)}><Edit2 className="w-3.5 h-3.5" /></Btn>
              <Btn size="sm" variant="danger" onClick={() => del(f.id)}><Trash2 className="w-3.5 h-3.5" /></Btn>
            </div>
          </div>
        ))}
        {(!features || features.length === 0) && <p className="text-sm text-gray-400 py-4">No updates yet.</p>}
      </div>
    </div>
  );
}

// ---------- Tab: Leaderboard ----------
function LeaderboardTab({ pw }: { pw: string }) {
  const qc = useQueryClient();
  const { data: settings } = useQuery<LeaderboardSettings>({
    queryKey: ["admin-leaderboard-settings"],
    queryFn: () => api.get("/api/admin/leaderboard-settings", pw),
  });

  const { data: ambassadors } = useQuery<AmbassadorWithStats[]>({
    queryKey: ["admin-ambassadors"],
    queryFn: () => api.get("/api/admin/ambassadors", pw),
  });

  const [overrides, setOverrides] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState<Record<number, boolean>>({});

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-leaderboard-settings"] });
    qc.invalidateQueries({ queryKey: ["admin-ambassadors"] });
  };

  const toggleVisible = async () => {
    await api.put("/api/admin/leaderboard-settings", { visible: !settings?.visible }, pw);
    refresh();
  };

  const setDisplaySize = async (size: number) => {
    await api.put("/api/admin/leaderboard-settings", { displaySize: size }, pw);
    refresh();
  };

  const saveOverride = async (ambId: number) => {
    setSaving((s) => ({ ...s, [ambId]: true }));
    const val = overrides[ambId];
    const override = val === "" || val === undefined ? null : parseInt(val);
    await api.patch(`/api/admin/ambassadors/${ambId}/engagement-override`, { manualEngagementOverride: override }, pw);
    setSaving((s) => ({ ...s, [ambId]: false }));
    refresh();
  };

  return (
    <div>
      <h2 className="text-lg font-bold text-gray-900 mb-6">Leaderboard Settings</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
        <div className="border border-gray-100 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-gray-900 text-sm">Visibility</div>
              <div className="text-xs text-gray-500 mt-0.5">
                {settings?.visible ? "Leaderboard is public" : "Leaderboard is hidden"}
              </div>
            </div>
            <button
              onClick={toggleVisible}
              className={`w-11 h-6 rounded-full transition-colors ${settings?.visible ? "bg-[#7890FF]" : "bg-gray-200"}`}
            >
              <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform mx-1 ${settings?.visible ? "translate-x-5" : "translate-x-0"}`} />
            </button>
          </div>
        </div>

        <div className="border border-gray-100 rounded-xl p-5">
          <div className="text-sm font-medium text-gray-900 mb-2">Display size</div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              defaultValue={settings?.displaySize ?? 10}
              min={1}
              max={100}
              onBlur={(e) => setDisplaySize(parseInt(e.target.value))}
              className="w-20 px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#7890FF]"
            />
            <span className="text-sm text-gray-500">top ambassadors</span>
          </div>
        </div>
      </div>

      <h3 className="font-semibold text-gray-900 mb-4 text-sm">Engagement Overrides</h3>
      <p className="text-xs text-gray-400 mb-4">Override a specific ambassador's engagement score. Leave blank to use the computed value.</p>

      <div className="space-y-2">
        {ambassadors?.map((a) => (
          <div key={a.id} className="flex items-center gap-4 border border-gray-100 rounded-xl px-4 py-3">
            <div className="flex-1 min-w-0">
              <div className="font-medium text-gray-900 text-sm">{a.name}</div>
              <div className="text-xs text-gray-500">Computed: {formatNumber(Math.round(a.totalEngagement))}</div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                placeholder={a.manualEngagementOverride != null ? String(a.manualEngagementOverride) : "No override"}
                value={overrides[a.id] ?? (a.manualEngagementOverride != null ? String(a.manualEngagementOverride) : "")}
                onChange={(e) => setOverrides((o) => ({ ...o, [a.id]: e.target.value }))}
                className="w-32 px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#7890FF]"
              />
              <Btn size="sm" onClick={() => saveOverride(a.id)} disabled={saving[a.id]}>
                <Check className="w-3.5 h-3.5" />
                {saving[a.id] ? "..." : "Set"}
              </Btn>
            </div>
          </div>
        ))}
        {(!ambassadors || ambassadors.length === 0) && <p className="text-sm text-gray-400 py-4">No ambassadors yet.</p>}
      </div>
    </div>
  );
}

// ---------- Tab: UTM ----------
function UtmTab({ pw }: { pw: string }) {
  const qc = useQueryClient();
  const [syncing, setSyncing] = useState(false);

  const { data: utmData } = useQuery<{
    links: UtmLink[];
    daily: UtmDaily[];
    lastSyncedAt: string | null;
    unmatched: string[];
  }>({
    queryKey: ["admin-utm"],
    queryFn: () => api.get("/api/admin/utm", pw),
  });

  const { data: config } = useQuery<UtmConfig>({
    queryKey: ["admin-utm-config"],
    queryFn: () => api.get("/api/admin/utm/config", pw),
  });

  const { data: ambassadors } = useQuery<Ambassador[]>({
    queryKey: ["admin-ambassadors"],
    queryFn: () => api.get("/api/admin/ambassadors", pw),
  });

  const ambMap = new Map(ambassadors?.map((a) => [a.id, a]) ?? []);

  const sync = async () => {
    setSyncing(true);
    try {
      await api.post<UtmSyncResult>("/api/admin/utm/sync", {}, pw);
      qc.invalidateQueries({ queryKey: ["admin-utm"] });
      qc.invalidateQueries({ queryKey: ["admin-utm-config"] });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-gray-900">UTM / Invites</h2>
        <Btn onClick={sync} disabled={syncing}>
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "Syncing..." : "Sync from Windsor.ai"}
        </Btn>
      </div>

      {/* Config status */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="border border-gray-100 rounded-xl p-4">
          <div className="text-xs text-gray-500 mb-1">Windsor.ai</div>
          <div className={`text-sm font-semibold ${config?.connected ? "text-green-600" : "text-gray-400"}`}>
            {config?.connected ? "Connected" : "Not configured"}
          </div>
        </div>
        <div className="border border-gray-100 rounded-xl p-4">
          <div className="text-xs text-gray-500 mb-1">Last synced</div>
          <div className="text-sm font-semibold text-gray-900">
            {utmData?.lastSyncedAt ? formatDate(utmData.lastSyncedAt) : "Never"}
          </div>
        </div>
        <div className="border border-gray-100 rounded-xl p-4">
          <div className="text-xs text-gray-500 mb-1">API Key</div>
          <div className={`text-sm font-semibold ${config?.apiKeyConfigured ? "text-green-600" : "text-red-500"}`}>
            {config?.apiKeyConfigured ? "Configured" : "Missing"}
          </div>
        </div>
      </div>

      {/* UTM links table */}
      <h3 className="font-semibold text-gray-900 mb-3 text-sm">Ambassador Links</h3>
      <div className="border border-gray-100 rounded-xl overflow-hidden mb-8">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Ambassador</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Clicks</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Conversions</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Link</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {utmData?.links.map((l) => {
              const amb = ambMap.get(l.ambassadorId);
              return (
                <tr key={l.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{amb?.name ?? `#${l.ambassadorId}`}</td>
                  <td className="px-4 py-3 text-gray-700">{formatNumber(l.clicks)}</td>
                  <td className="px-4 py-3 text-gray-700">{formatNumber(l.conversions)}</td>
                  <td className="px-4 py-3">
                    <a href={l.link} target="_blank" rel="noopener noreferrer" className="text-[#7890FF] hover:underline flex items-center gap-1 text-xs">
                      <Link className="w-3 h-3" />
                      UTM link
                    </a>
                  </td>
                </tr>
              );
            })}
            {(!utmData?.links || utmData.links.length === 0) && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-gray-400 text-sm">
                  No data yet. Sync from Windsor.ai to populate.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Unmatched campaigns */}
      {utmData?.unmatched && utmData.unmatched.length > 0 && (
        <div>
          <h3 className="font-semibold text-gray-900 mb-3 text-sm">Unmatched Campaigns</h3>
          <p className="text-xs text-gray-500 mb-3">
            These UTM campaigns could not be matched to any ambassador. Check spelling or add the missing ambassador.
          </p>
          <div className="space-y-1">
            {utmData.unmatched.map((c) => (
              <div key={c} className="flex items-center gap-2 px-4 py-2 bg-amber-50 border border-amber-100 rounded-lg">
                <span className="text-sm text-amber-800 font-mono">{c}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Main Admin ----------
const TABS = [
  { id: "ambassadors", label: "Ambassadors" },
  { id: "content", label: "Content stream" },
  { id: "official", label: "Official posts" },
  { id: "updates", label: "Updates" },
  { id: "leaderboard", label: "Leaderboard" },
  { id: "utm", label: "UTM / Invites" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function Admin() {
  const { pw, save } = useAdminPassword();
  const [authed, setAuthed] = useState(!!pw);
  const [tab, setTab] = useState<TabId>("ambassadors");

  if (!authed) {
    return (
      <LoginGate
        onLogin={(password) => {
          save(password);
          setAuthed(true);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-100 sticky top-0 z-50 bg-white">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <a href="/" className="text-sm text-gray-400 hover:text-gray-600 transition-colors">
              Norton Neo
            </a>
            <span className="text-gray-200">/</span>
            <span className="text-sm font-medium text-gray-900">Admin</span>
          </div>
          <button
            onClick={() => {
              sessionStorage.removeItem("admin_password");
              setAuthed(false);
            }}
            className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex gap-1 mb-8 border-b border-gray-100 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px ${
                tab === t.id
                  ? "border-[#7890FF] text-[#7890FF]"
                  : "border-transparent text-gray-500 hover:text-gray-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "ambassadors" && <AmbassadorsTab pw={pw} />}
        {tab === "content" && <ContentTab pw={pw} />}
        {tab === "official" && <OfficialPostsTab pw={pw} />}
        {tab === "updates" && <UpdatesTab pw={pw} />}
        {tab === "leaderboard" && <LeaderboardTab pw={pw} />}
        {tab === "utm" && <UtmTab pw={pw} />}
      </div>
    </div>
  );
}
