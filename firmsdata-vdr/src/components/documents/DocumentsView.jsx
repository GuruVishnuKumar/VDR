"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  FolderOpen, File, Upload, Download, Star, Plus,
  ChevronRight, Home, Trash2,
} from "lucide-react";
import { clsx } from "clsx";
import { format } from "date-fns";
import { formatBytes } from "@/lib/utils";

export function DocumentsView({ room, user, initialFolders }) {
  const router = useRouter();
  const isAdmin = ["company_owner", "super_admin", "admin", "sub_admin"].includes(user.role);

  const [currentFolder, setCurrentFolder] = useState(null);
  const [breadcrumbs, setBreadcrumbs] = useState([]);
  const [folders, setFolders] = useState(initialFolders);
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [selectedItems, setSelectedItems] = useState(new Set());

  const loadFolder = async (folder) => {
    setCurrentFolder(folder);
    setSelectedItems(new Set());

    if (folder) {
      const [fRes, dRes] = await Promise.all([
        fetch(`/api/folders?room_id=${room.id}&parent_id=${folder.id}`),
        fetch(`/api/documents?folder_id=${folder.id}`),
      ]);
      setFolders(await fRes.json());
      setDocuments(await dRes.json());
    } else {
      const fRes = await fetch(`/api/folders?room_id=${room.id}&parent_id=null`);
      setFolders(await fRes.json());
      setDocuments([]);
    }
  };

  const navigateToFolder = async (folder) => {
    setBreadcrumbs((prev) => [...prev, folder]);
    await loadFolder(folder);
  };

  const navigateToBreadcrumb = async (index) => {
    if (index === -1) {
      setBreadcrumbs([]);
      await loadFolder(null);
    } else {
      const target = breadcrumbs[index];
      setBreadcrumbs((prev) => prev.slice(0, index + 1));
      await loadFolder(target);
    }
  };

  const onDrop = useCallback(async (acceptedFiles) => {
    if (!currentFolder) { toast.error("Select a folder before uploading"); return; }
    setUploading(true);

    for (const file of acceptedFiles) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder_id", currentFolder.id);
      formData.append("room_id", room.id);

      const res = await fetch("/api/documents/upload", { method: "POST", body: formData });
      if (!res.ok) {
        toast.error(`Failed to upload ${file.name}`);
      } else {
        toast.success(`${file.name} uploaded`);
      }
    }

    setUploading(false);
    await loadFolder(currentFolder);
  }, [currentFolder, room.id]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    noClick: true,
    disabled: !isAdmin || !currentFolder,
  });

  const handleDownload = async (doc) => {
    const res = await fetch(`/api/documents/${doc.id}/download`);
    if (!res.ok) { toast.error("Download failed"); return; }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.original_name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBookmark = async (folderId, docId) => {
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folder_id: folderId || null, document_id: docId || null }),
    });
    const json = await res.json();
    toast.success(json.removed ? "Bookmark removed" : "Bookmarked");
  };

  const handleDelete = async (doc) => {
    if (!confirm(`Move "${doc.name}" to trash?`)) return;
    const res = await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
    if (!res.ok) { toast.error("Delete failed"); return; }
    toast.success("Moved to trash");
    await loadFolder(currentFolder);
  };

  const createFolder = async () => {
    const name = window.prompt("Folder name:");
    if (!name?.trim()) return;
    const res = await fetch("/api/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), room_id: room.id, parent_id: currentFolder?.id || null }),
    });
    if (!res.ok) { toast.error("Failed to create folder"); return; }
    await loadFolder(currentFolder);
    toast.success("Folder created");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{room.name}</h1>
          {room.description && <p className="text-sm text-gray-500 mt-0.5">{room.description}</p>}
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <button onClick={createFolder} className="btn-secondary">
              <Plus className="h-4 w-4" /> Add Folder
            </button>
            {currentFolder && (
              <label className={clsx("btn-primary cursor-pointer", uploading && "opacity-50 pointer-events-none")}>
                <Upload className="h-4 w-4" />
                {uploading ? "Uploading…" : "Upload"}
                <input {...getInputProps()} className="sr-only" />
              </label>
            )}
          </div>
        )}
      </div>

      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1 text-sm text-gray-500" aria-label="Breadcrumb">
        <button onClick={() => navigateToBreadcrumb(-1)} className="flex items-center gap-1 hover:text-brand-600">
          <Home className="h-3.5 w-3.5" /> Home
        </button>
        {breadcrumbs.map((crumb, i) => (
          <span key={crumb.id} className="flex items-center gap-1">
            <ChevronRight className="h-3.5 w-3.5 text-gray-300" />
            <button
              onClick={() => navigateToBreadcrumb(i)}
              className={clsx("hover:text-brand-600", i === breadcrumbs.length - 1 && "text-gray-900 font-medium")}
            >
              {crumb.name}
            </button>
          </span>
        ))}
      </nav>

      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={clsx("card min-h-[400px] relative transition-colors", isDragActive && "border-brand-400 bg-brand-50")}
      >
        {isDragActive && (
          <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-brand-50/80 z-10">
            <p className="text-brand-700 font-semibold text-lg">Drop files here to upload</p>
          </div>
        )}

        {/* Table header */}
        <div className="border-b border-gray-100 px-5 py-3 grid grid-cols-12 gap-4 text-xs font-medium text-gray-400 uppercase tracking-wide">
          <div className="col-span-1">
            <input type="checkbox" className="rounded border-gray-300" onChange={(e) => {
              if (e.target.checked) {
                setSelectedItems(new Set([...folders.map((f) => f.id), ...documents.map((d) => d.id)]));
              } else {
                setSelectedItems(new Set());
              }
            }} />
          </div>
          <div className="col-span-5">Name</div>
          <div className="col-span-2">Uploaded</div>
          <div className="col-span-2">Size</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>

        {/* Folders */}
        {folders.map((folder) => (
          <div key={folder.id} className="border-b border-gray-50 px-5 py-3 grid grid-cols-12 gap-4 items-center hover:bg-gray-50 group">
            <div className="col-span-1">
              <input type="checkbox" className="rounded border-gray-300"
                checked={selectedItems.has(folder.id)}
                onChange={(e) => {
                  const next = new Set(selectedItems);
                  e.target.checked ? next.add(folder.id) : next.delete(folder.id);
                  setSelectedItems(next);
                }}
              />
            </div>
            <button className="col-span-5 flex items-center gap-2 text-left" onClick={() => navigateToFolder(folder)}>
              <FolderOpen className="h-4 w-4 text-brand-500 shrink-0" />
              <span className="text-sm font-medium text-gray-900 hover:text-brand-600 truncate">{folder.name}</span>
            </button>
            <div className="col-span-2 text-xs text-gray-400">{format(new Date(folder.created_at), "MMM d, yyyy")}</div>
            <div className="col-span-2 text-xs text-gray-400">—</div>
            <div className="col-span-2 flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => handleBookmark(folder.id, null)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-amber-500" aria-label="Bookmark">
                <Star className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}

        {/* Documents */}
        {documents.map((doc) => (
          <div key={doc.id} className="border-b border-gray-50 px-5 py-3 grid grid-cols-12 gap-4 items-center hover:bg-gray-50 group">
            <div className="col-span-1">
              <input type="checkbox" className="rounded border-gray-300"
                checked={selectedItems.has(doc.id)}
                onChange={(e) => {
                  const next = new Set(selectedItems);
                  e.target.checked ? next.add(doc.id) : next.delete(doc.id);
                  setSelectedItems(next);
                }}
              />
            </div>
            <div className="col-span-5 flex items-center gap-2">
              <File className="h-4 w-4 text-gray-400 shrink-0" />
              <span className="text-sm text-gray-900 truncate">{doc.name}</span>
              {doc.version > 1 && <span className="badge bg-blue-50 text-blue-600">v{doc.version}</span>}
            </div>
            <div className="col-span-2 text-xs text-gray-400">{format(new Date(doc.created_at), "MMM d, yyyy")}</div>
            <div className="col-span-2 text-xs text-gray-400">{formatBytes(doc.file_size)}</div>
            <div className="col-span-2 flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => handleBookmark(null, doc.id)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-amber-500" aria-label="Bookmark">
                <Star className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => handleDownload(doc)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-brand-600" aria-label="Download">
                <Download className="h-3.5 w-3.5" />
              </button>
              {isAdmin && (
                <button onClick={() => handleDelete(doc)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-red-500" aria-label="Delete">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}

        {folders.length === 0 && documents.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FolderOpen className="h-10 w-10 text-gray-200 mb-3" />
            <p className="text-sm text-gray-400">
              {currentFolder ? "This folder is empty" : "No folders yet — create one to get started"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
