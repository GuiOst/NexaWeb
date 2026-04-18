import { FormEvent, useEffect, useMemo, useState } from "react";
import { env } from "../lib/env";
import { supabase } from "../lib/supabase";
import { PhotoVisibility, Profile } from "../types/database";

type AdminPhotoManagerProps = {
  adminId: string;
};

function sanitizeFileName(fileName: string) {
  return fileName.toLowerCase().replace(/[^a-z0-9.-]+/g, "-");
}

function escapeSearchTerm(term: string) {
  return term.replace(/[,*()]/g, " ").trim();
}

export function AdminPhotoManager({ adminId }: AdminPhotoManagerProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deleteTitle, setDeleteTitle] = useState("");
  const [visibility, setVisibility] = useState<PhotoVisibility>("public");
  const [available, setAvailable] = useState(true);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [userSearch, setUserSearch] = useState("");
  const [candidates, setCandidates] = useState<Profile[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<Profile[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [deleteStatus, setDeleteStatus] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadCandidates() {
      if (visibility !== "restricted") {
        setCandidates([]);
        setStatus(null);
        return;
      }

      const sanitizedSearch = escapeSearchTerm(userSearch);
      let query = supabase
        .from("profiles")
        .select("id, full_name, email, is_admin, created_at")
        .order("created_at", { ascending: false })
        .limit(12);

      if (sanitizedSearch) {
        query = query.or(
          `full_name.ilike.*${sanitizedSearch}*,email.ilike.*${sanitizedSearch}*`,
        );
      }

      const { data, error } = await query;

      if (active) {
        if (error) {
          setStatus(`Nao foi possivel buscar usuarios: ${error.message}`);
          setCandidates([]);
          return;
        }

        setCandidates((data as Profile[] | null) ?? []);
        setStatus(null);
      }
    }

    void loadCandidates();

    return () => {
      active = false;
    };
  }, [userSearch, visibility]);

  const visibleCandidates = useMemo(
    () =>
      candidates.filter(
        (candidate) =>
          !selectedUsers.some((selected) => selected.id === candidate.id),
      ),
    [candidates, selectedUsers],
  );

  function handleSelectUser(profile: Profile) {
    setSelectedUsers((current) => [...current, profile]);
  }

  function handleRemoveUser(userId: string) {
    setSelectedUsers((current) =>
      current.filter((profile) => profile.id !== userId),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!title.trim()) {
      setStatus("Informe um titulo para a foto.");
      return;
    }

    if (!previewFile || !originalFile) {
      setStatus("Envie o preview e o arquivo original.");
      return;
    }

    if (visibility === "restricted" && selectedUsers.length === 0) {
      setStatus("Escolha ao menos um usuario para uma foto restrita.");
      return;
    }

    setSubmitting(true);
    setStatus(null);

    const previewPath = `${adminId}/${crypto.randomUUID()}-${sanitizeFileName(previewFile.name)}`;
    const originalPath = `${adminId}/${crypto.randomUUID()}-${sanitizeFileName(originalFile.name)}`;

    const { error: previewError } = await supabase.storage
      .from(env.previewBucket)
      .upload(previewPath, previewFile, {
        upsert: false,
      });

    if (previewError) {
      setStatus(`Falha ao enviar preview: ${previewError.message}`);
      setSubmitting(false);
      return;
    }

    const { error: originalError } = await supabase.storage
      .from(env.originalBucket)
      .upload(originalPath, originalFile, {
        upsert: false,
      });

    if (originalError) {
      setStatus(`Falha ao enviar original: ${originalError.message}`);
      setSubmitting(false);
      return;
    }

    const { data: insertedPhoto, error: insertError } = await supabase
      .from("photos")
      .insert({
        title: title.trim(),
        description: description.trim() || null,
        preview_path: previewPath,
        original_path: originalPath,
        visibility,
        available,
        created_by: adminId,
      })
      .select("id")
      .single();

    if (insertError) {
      setStatus(`Falha ao salvar foto: ${insertError.message}`);
      setSubmitting(false);
      return;
    }

    if (visibility === "restricted" && insertedPhoto) {
      const grantsPayload = selectedUsers.map((profile) => ({
        photo_id: insertedPhoto.id,
        user_id: profile.id,
      }));

      const { error: grantsError } = await supabase
        .from("photo_access_grants")
        .insert(grantsPayload);

      if (grantsError) {
        setStatus(`Foto criada, mas houve erro ao liberar usuarios: ${grantsError.message}`);
        setSubmitting(false);
        return;
      }
    }

    setTitle("");
    setDescription("");
    setVisibility("public");
    setAvailable(true);
    setPreviewFile(null);
    setOriginalFile(null);
    setSelectedUsers([]);
    setUserSearch("");
    setStatus("Foto publicada com sucesso.");
    setSubmitting(false);
  }

  async function handleDeleteByTitle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedTitle = deleteTitle.trim();

    if (!normalizedTitle) {
      setDeleteStatus("Digite o nome exato da foto que deseja apagar.");
      return;
    }

    setDeleting(true);
    setDeleteStatus(null);

    const { data: matches, error: searchError } = await supabase
      .from("photos")
      .select("id, title, preview_path, original_path")
      .ilike("title", normalizedTitle);

    if (searchError) {
      setDeleteStatus(`Nao foi possivel localizar a foto: ${searchError.message}`);
      setDeleting(false);
      return;
    }

    const photos =
      ((matches as Array<{
        id: string;
        title: string;
        preview_path: string;
        original_path: string;
      }> | null) ?? []);

    if (photos.length === 0) {
      setDeleteStatus("Nenhuma foto encontrada com esse nome.");
      setDeleting(false);
      return;
    }

    if (photos.length > 1) {
      setDeleteStatus(
        "Existe mais de uma foto com esse nome. Use um titulo unico antes de apagar para evitar remover a foto errada.",
      );
      setDeleting(false);
      return;
    }

    const targetPhoto = photos[0];
    const storageWarnings: string[] = [];

    const { error: previewDeleteError } = await supabase.storage
      .from(env.previewBucket)
      .remove([targetPhoto.preview_path]);

    if (previewDeleteError) {
      storageWarnings.push("preview");
    }

    const { error: originalDeleteError } = await supabase.storage
      .from(env.originalBucket)
      .remove([targetPhoto.original_path]);

    if (originalDeleteError) {
      storageWarnings.push("original");
    }

    const { error: deleteError } = await supabase
      .from("photos")
      .delete()
      .eq("id", targetPhoto.id);

    if (deleteError) {
      setDeleteStatus(`Nao foi possivel apagar a foto: ${deleteError.message}`);
      setDeleting(false);
      return;
    }

    setDeleteTitle("");
    setDeleteStatus(
      storageWarnings.length > 0
        ? `Foto apagada do banco, mas nao foi possivel remover o arquivo ${storageWarnings.join(" e ")} do Storage.`
        : "Foto apagada com sucesso.",
    );
    setDeleting(false);
  }

  return (
    <section className="glass-panel rounded-[2rem] p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-gold">
            Painel admin
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            Postar nova foto
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-mist">
            Defina se a foto sera publica, visivel para qualquer usuario logado
            ou restrita apenas para usuarios selecionados.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div className="grid gap-5 lg:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm text-mist">Titulo</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-gold/50"
              placeholder="Ex.: Editorial Sunset"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm text-mist">Visibilidade</span>
            <select
              value={visibility}
              onChange={(event) =>
                setVisibility(event.target.value as PhotoVisibility)
              }
              className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-gold/50"
            >
              <option value="public">Publica</option>
              <option value="authenticated">Somente logados</option>
              <option value="restricted">Usuarios especificos</option>
            </select>
          </label>
        </div>

        <label className="block">
          <span className="mb-2 block text-sm text-mist">Descricao</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={4}
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-gold/50"
            placeholder="Descreva a atmosfera, estilo ou finalidade da foto."
          />
        </label>

        <div className="grid gap-5 lg:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm text-mist">Arquivo de preview</span>
            <input
              type="file"
              accept="image/*"
              onChange={(event) => setPreviewFile(event.target.files?.[0] ?? null)}
              className="w-full rounded-2xl border border-dashed border-white/15 bg-white/5 px-4 py-3 text-sm text-mist"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm text-mist">Arquivo original</span>
            <input
              type="file"
              accept="image/*"
              onChange={(event) => setOriginalFile(event.target.files?.[0] ?? null)}
              className="w-full rounded-2xl border border-dashed border-white/15 bg-white/5 px-4 py-3 text-sm text-mist"
            />
          </label>
        </div>

        <label className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-4">
          <input
            type="checkbox"
            checked={available}
            onChange={(event) => setAvailable(event.target.checked)}
            className="h-4 w-4 rounded border-white/20 bg-base"
          />
          <span className="text-sm text-white">
            Foto disponivel na galeria assim que for publicada
          </span>
        </label>

        {visibility === "restricted" ? (
          <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  Liberar usuarios especificos
                </h3>
                <p className="mt-2 max-w-2xl text-sm leading-7 text-mist">
                  Busque por nome ou e-mail e monte a lista de quem podera ver
                  esta foto dentro da galeria.
                </p>
              </div>
              <input
                value={userSearch}
                onChange={(event) => setUserSearch(event.target.value)}
                className="w-full max-w-md rounded-2xl border border-white/10 bg-base/70 px-4 py-3 text-sm text-white outline-none transition focus:border-gold/50"
                placeholder="Buscar por nome ou e-mail"
              />
            </div>

            {selectedUsers.length > 0 ? (
              <div className="mt-5 flex flex-wrap gap-3">
                {selectedUsers.map((profile) => (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => handleRemoveUser(profile.id)}
                    className="rounded-full border border-gold/30 bg-gold/10 px-4 py-2 text-sm text-gold"
                  >
                    {profile.full_name || profile.email} - remover
                  </button>
                ))}
              </div>
            ) : null}

            <div className="mt-5 grid gap-3">
              {visibleCandidates.map((profile) => (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => handleSelectUser(profile)}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-base/70 px-4 py-4 text-left transition hover:border-gold/40"
                >
                  <div>
                    <p className="text-sm font-medium text-white">
                      {profile.full_name || "Usuario sem nome"}
                    </p>
                    <p className="mt-1 text-sm text-mist">{profile.email}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {profile.is_admin ? (
                      <span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-[10px] uppercase tracking-[0.25em] text-gold">
                        Admin
                      </span>
                    ) : null}
                    <span className="text-xs uppercase tracking-[0.25em] text-gold">
                      Selecionar
                    </span>
                  </div>
                </button>
              ))}
              {visibleCandidates.length === 0 ? (
                <p className="text-sm text-mist">
                  {userSearch.trim()
                    ? "Nenhum usuario encontrado para esta busca."
                    : "Comece digitando um nome ou e-mail para localizar usuarios."}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        {status ? <p className="text-sm text-gold">{status}</p> : null}

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitting ? "Publicando..." : "Postar foto"}
        </button>
      </form>

      <div className="mt-10 border-t border-white/10 pt-8">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-gold">
            Remocao admin
          </p>
          <h3 className="mt-2 text-2xl font-semibold text-white">
            Deletar foto pelo nome
          </h3>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-mist">
            Digite o nome exato da foto para remover o registro da galeria. Se
            houver mais de uma foto com o mesmo titulo, a exclusao sera
            bloqueada por seguranca.
          </p>
        </div>

        <form onSubmit={handleDeleteByTitle} className="mt-6 space-y-4">
          <label className="block">
            <span className="mb-2 block text-sm text-mist">Nome da foto</span>
            <input
              value={deleteTitle}
              onChange={(event) => setDeleteTitle(event.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-gold/50"
              placeholder="Digite o titulo exato da foto"
            />
          </label>

          {deleteStatus ? (
            <p className="text-sm text-gold">{deleteStatus}</p>
          ) : null}

          <button
            type="submit"
            disabled={deleting}
            className="inline-flex items-center justify-center rounded-full border border-red-300/20 bg-red-400/10 px-6 py-3 text-sm font-semibold text-red-100 transition hover:bg-red-400/20 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {deleting ? "Apagando..." : "Deletar foto"}
          </button>
        </form>
      </div>
    </section>
  );
}
