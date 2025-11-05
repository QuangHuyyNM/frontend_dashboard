// src/components/dashboard/ResourcesPage.tsx
import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen, UploadCloud, Link as LinkIcon, Eye, Trash, Edit, Search, File as FileIcon,
  Image as ImageIcon, Video, FolderArchive, HelpCircle
} from "lucide-react";
import resourcesService, { ResourceRow } from "../../services/resourcesService";
import { Course, ClassInfo, User } from "../../types";
import { hasPermissions, inAllowedRoles } from "../../utils/rbac";
import { Modal } from "../common/Modal";
import api from "../../services/axiosClient";

// --- Types and Constants ---

export type Resource = {
  id: string;
  title: string;
  description?: string | null;
  courseId?: string | null;
  classCode?: string | null;
  tags?: string[] | null;
  type?: string | null;
  url?: string | null;
  fileName?: string | null;
  size?: number | null;
  createdAt?: string | null;
  createdBy?: string | null;
  raw?: any;
};

const DATA_URI_PLACEHOLDER = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='600' viewBox='0 0 24 24'%3E%3Crect width='100%25' height='100%25' fill='%23f3f4f6'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-size='12' fill='%239ca3af'%3ENo%20Preview%3C/text%3E%3C/svg%3E";

interface ResourcesPageProps {
  currentUser: User | null;
  courses?: Course[];
  classes?: ClassInfo[];
  resourceEndpoint?: string;
}

const DEFAULT_PAGE_LIMIT = 20;

// Cải tiến: Component Icon động dựa trên loại file
const TypeIcon = ({ type }: { type?: string | null }) => {
  const t = (type || "").toLowerCase();
  if (t.includes("pdf")) return <FileIcon className="text-red-500" size={24} />;
  if (t.includes("image")) return <ImageIcon className="text-purple-500" size={24} />;
  if (t.includes("video")) return <Video className="text-blue-500" size={24} />;
  if (t.includes("zip") || t.includes("archive")) return <FolderArchive className="text-yellow-500" size={24} />;
  if (t.includes("link")) return <LinkIcon className="text-green-500" size={24} />;
  return <HelpCircle className="text-gray-400" size={24} />;
};


// --- Main Component ---

const ResourcesPage: React.FC<ResourcesPageProps> = ({
  currentUser,
  courses = [],
  classes = [],
  resourceEndpoint = "/resources",
}) => {
  // ----- PHẦN LOGIC VÀ STATE GIỮ NGUYÊN 100% -----
  const [items, setItems] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_PAGE_LIMIT);
  const [total, setTotal] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [filterCourse, setFilterCourse] = useState<string>("");
  const [filterClass, setFilterClass] = useState<string>("");
  const [showUpload, setShowUpload] = useState(false);
  const [showCreateLink, setShowCreateLink] = useState(false);
  const [showPreview, setShowPreview] = useState<Resource | null>(null);
  const [editing, setEditing] = useState<Resource | null>(null);

  const canEdit = useMemo(
    () => Boolean(currentUser && (hasPermissions(currentUser, ["EDIT_CLASS"]) || (hasPermissions(currentUser, ["VIEW_ACADEMICS"]) && inAllowedRoles(currentUser, ["ACADEMIC", "CEO"])))),
    [currentUser]
  );

  useEffect(() => {
    loadResources();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, query, filterCourse, filterClass, resourceEndpoint]);

  const normalizeRow = (r: any): Resource => {
    const url = r.url ?? r.file_url ?? r.fileUrl ?? r.downloadUrl ?? r.link ?? null;
    const type = (r.type || r.mime_type || r.mimeType || "").toString();
    const tagsString = Array.isArray(r.tags) ? r.tags.join(', ') : (typeof r.tags === 'string' ? r.tags : null);
    
    return {
      id: String(r.id ?? r._id ?? r.resource_id ?? r.name ?? Math.random()),
      title: r.title ?? r.name ?? r.file_name ?? "Untitled",
      description: r.description ?? null,
      courseId: r.course_id ?? r.courseId ?? null,
      classCode: r.class_code ?? r.classCode ?? null,
      tags: tagsString ? tagsString.split(',').map(t => t.trim()) : null,
      type,
      url,
      fileName: r.file_name ?? r.fileName ?? null,
      size: r.file_size ?? r.size ?? null,
      createdAt: r.created_at ?? r.createdAt ?? null,
      createdBy: r.created_by ?? r.createdBy ?? null,
      raw: r,
    };
  };

  async function loadResources() {
    setLoading(true);
    setError(null);
    try {
      const params: any = { page, limit };
      if (query) params.q = query;
      if (filterCourse) params.courseId = filterCourse;
      if (filterClass) params.classCode = filterClass;

      let payload: any = await resourcesService.fetchResources(params);
      let rows: any[] = [];
      let tot: number | null = null;
      
      if (Array.isArray(payload)) {
        rows = payload;
      } else if (payload && typeof payload === 'object') {
        rows = payload.rows || payload.data || payload.items || [];
        tot = payload.total ?? payload.meta?.total ?? null;
      }

      const normalized = rows.map((r: any) => normalizeRow(r));
      setItems(normalized);
      if (tot != null) setTotal(Number(tot));
      else setTotal(null);

    } catch (err: any) {
      console.error("Error loading resources", err);
      setError(err?.response?.data?.message ?? err?.message ?? "Lỗi khi tải tài nguyên.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }
  
  const createLinkResource = async (payload: { title: string; url: string; courseId?: string; classCode?: string; tags?: string[] }) => {
    try {
      await resourcesService.createLinkResource(payload as any);
      await loadResources();
      setShowCreateLink(false);
    } catch (err) {
      console.error("create link resource error", err);
      throw err;
    }
  };

  const uploadFile = async (file: File, metadata: { title?: string; description?: string; courseId?: string; classCode?: string; tags?: string[] }) => {
    try {
      await resourcesService.uploadResourceFile(file, metadata);
      await loadResources();
      setShowUpload(false);
    } catch (err) {
      console.error("upload error", err);
      throw err;
    }
  };

  const doDelete = async (id: string) => {
    if (!confirm("Bạn có chắc muốn xóa tài nguyên này?")) return;
    try {
      await resourcesService.deleteResource(id);
      setItems((p) => p.filter((x) => x.id !== id));
    } catch (err) {
      console.error("delete resource", err);
      alert("Xóa thất bại");
    }
  };
  
  const openPreview = (res: Resource) => {
    if (!res.url) {
      setShowPreview({ ...res, url: DATA_URI_PLACEHOLDER });
      return;
    }
    setShowPreview(res);
  };
  
  // ----- PHẦN GIAO DIỆN ĐƯỢC THIẾT KẾ LẠI HOÀN TOÀN -----
  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
            <BookOpen size={28} />
            Giáo án & Tài nguyên
          </h1>
          <p className="text-gray-500 mt-1">Quản lý, tải lên và chia sẻ tài liệu học tập.</p>
        </div>
        {canEdit && (
          <div className="flex items-center gap-3 mt-4 md:mt-0">
            <button
              onClick={() => setShowCreateLink(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              <LinkIcon size={16} /> Tạo Link
            </button>
            <button
              onClick={() => setShowUpload(true)}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors"
            >
              <UploadCloud size={16} /> Tải Tệp
            </button>
          </div>
        )}
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder="Tìm theo tiêu đề, mô tả..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <select
            value={filterCourse}
            onChange={(e) => { setFilterCourse(e.target.value); setPage(1); }}
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Tất cả khoá học</option>
            {courses.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </select>
          <select
            value={filterClass}
            onChange={(e) => { setFilterClass(e.target.value); setPage(1); }}
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Tất cả các lớp</option>
            {classes.map((c) => (<option key={c.classCode} value={c.classCode}>{c.classCode} — {c.courseName}</option>))}
          </select>
          <div className="text-sm text-gray-500 flex items-center justify-start md:justify-end">
            {total != null ? `Tổng ${total} tài nguyên` : `${items.length} kết quả`}
          </div>
        </div>
      </div>
      
      {/* Content Area */}
      {loading ? (
        <div className="text-center py-16"><p className="text-gray-500">Đang tải dữ liệu...</p></div>
      ) : error ? (
        <div className="text-center py-16 p-4 bg-red-50 text-red-700 rounded-lg">{error}</div>
      ) : items.length === 0 ? (
        <div className="text-center py-16 p-4 bg-gray-100 rounded-lg">
          <h3 className="font-semibold text-gray-700">Không tìm thấy tài nguyên</h3>
          <p className="text-gray-500 mt-1">Hãy thử thay đổi bộ lọc hoặc tạo tài nguyên mới.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map((r) => (
            <div key={r.id} className="bg-white rounded-lg shadow-md border border-gray-200 flex flex-col hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
              <div className="p-4 flex-grow">
                <div className="flex items-start gap-4">
                  <TypeIcon type={r.type || r.fileName} />
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-800 leading-tight">{r.title}</h4>
                    <p className="text-xs text-gray-500 mt-1">
                      {r.courseId || "Chung"} • {r.classCode || "Chung"}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-gray-600 mt-3 line-clamp-3 h-[60px]">{r.description || "Không có mô tả."}</p>
              </div>
              <div className="border-t p-2 bg-gray-50">
                <div className="grid grid-cols-3 gap-2">
                    <button onClick={() => openPreview(r)} className="flex items-center justify-center gap-1.5 w-full py-1.5 text-xs font-semibold border rounded-md bg-white text-gray-700 hover:bg-gray-100 transition-colors">
                        <Eye size={14} /> Xem
                    </button>
                    {canEdit && (
                      <>
                        <button onClick={() => setEditing(r)} className="flex items-center justify-center gap-1.5 w-full py-1.5 text-xs font-semibold border rounded-md bg-white text-blue-600 hover:bg-blue-50 transition-colors">
                          <Edit size={14} /> Sửa
                        </button>
                        <button onClick={() => doDelete(r.id)} className="flex items-center justify-center gap-1.5 w-full py-1.5 text-xs font-semibold border rounded-md bg-white text-red-600 hover:bg-red-50 transition-colors">
                          <Trash size={14} /> Xóa
                        </button>
                      </>
                    )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {/* Pagination */}
      <div className="mt-8 flex items-center justify-between">
        <div className="text-sm text-gray-600">Trang <strong>{page}</strong> • Hiển thị <strong>{limit}</strong> kết quả</div>
        <div className="flex gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-4 py-2 border rounded-md bg-white font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Trước
          </button>
          <button
            disabled={items.length < limit}
            onClick={() => setPage((p) => p + 1)}
            className="px-4 py-2 border rounded-md bg-white font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Tiếp
          </button>
        </div>
      </div>
      
      {/* Modals */}
      {showUpload && ( <Modal title="Tải lên tài nguyên mới" onClose={() => setShowUpload(false)}>
        <UploadForm onCancel={() => setShowUpload(false)} onUpload={uploadFile} courses={courses} classes={classes} />
      </Modal>)}
      {showCreateLink && ( <Modal title="Tạo tài nguyên dạng liên kết" onClose={() => setShowCreateLink(false)}>
        <CreateLinkForm onCancel={() => setShowCreateLink(false)} onSubmit={createLinkResource} courses={courses} classes={classes} />
      </Modal>)}
      {showPreview && ( <Modal title={showPreview.title} onClose={() => setShowPreview(null)}>
        <ResourcePreview resource={showPreview} />
      </Modal>)}
      {editing && ( <Modal title={`Chỉnh sửa: ${editing.title}`} onClose={() => setEditing(null)}>
        <EditResourceForm resource={editing} onSaved={() => { setEditing(null); loadResources(); }} onCancel={() => setEditing(null)} />
      </Modal>)}
    </div>
  );
};

export default ResourcesPage;

// ----- CÁC COMPONENT CON ĐÃ ĐƯỢC LÀM LẠI GIAO DIỆN ĐẦY ĐỦ -----

function UploadForm({ onUpload, onCancel, courses, classes }: any) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [courseId, setCourseId] = useState("");
  const [classCode, setClassCode] = useState("");
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!file) return alert("Vui lòng chọn một tệp để tải lên.");
    setSaving(true);
    try {
      await onUpload(file, {
        title: title || file.name,
        description,
        courseId: courseId || undefined,
        classCode: classCode || undefined,
        tags: tags ? tags.split(",").map((t: string) => t.trim()) : [],
      });
    } catch (err) {
      console.error(err);
      alert("Tải lên thất bại. Vui lòng thử lại.");
    } finally { setSaving(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Chọn tệp*</label>
        <input required onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)} type="file" className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"/>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề (để trống nếu muốn dùng tên tệp)</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="VD: Bài giảng chương 1" className="w-full border-gray-300 p-2 border rounded-md" />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="w-full border-gray-300 p-2 border rounded-md" rows={3}/>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="w-full border-gray-300 p-2 border rounded-md">
          <option value="">Chọn khoá (tùy chọn)</option>
          {(courses || []).map((c: Course) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={classCode} onChange={(e) => setClassCode(e.target.value)} className="w-full border-gray-300 p-2 border rounded-md">
          <option value="">Chọn lớp (tùy chọn)</option>
          {(classes || []).map((c: ClassInfo) => <option key={c.classCode} value={c.classCode}>{c.classCode}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Tags (phân tách bởi dấu phẩy ,)</label>
        <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="VD: grammar, pdf, ielts" className="w-full border-gray-300 p-2 border rounded-md" />
      </div>
      <div className="flex justify-end gap-3 pt-4 border-t mt-4">
        <button type="button" onClick={onCancel} className="px-4 py-2 border rounded-lg bg-gray-100 font-semibold text-gray-700 hover:bg-gray-200">Hủy</button>
        <button type="submit" disabled={saving} className="px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 disabled:bg-green-300">{saving ? "Đang tải lên..." : "Tải lên"}</button>
      </div>
    </form>
  );
}

function CreateLinkForm({ onSubmit, onCancel, courses, classes }: any) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [courseId, setCourseId] = useState("");
  const [classCode, setClassCode] = useState("");
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: any) => {
    e.preventDefault();
    if (!title || !url) return alert("Tiêu đề và URL là bắt buộc.");
    setSaving(true);
    try {
      await onSubmit({ title, url, courseId: courseId || undefined, classCode: classCode || undefined, tags: tags ? tags.split(",").map((t: string) => t.trim()) : [] });
    } catch (err) {
      console.error(err);
      alert("Tạo thất bại. Vui lòng thử lại.");
    } finally { setSaving(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
       <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề*</label>
        <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="VD: Tài liệu tham khảo về thì Hiện tại đơn" className="w-full border-gray-300 p-2 border rounded-md" />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">URL*</label>
        <input required value={url} onChange={(e) => setUrl(e.target.value)} type="url" placeholder="https://..." className="w-full border-gray-300 p-2 border rounded-md" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="w-full border-gray-300 p-2 border rounded-md">
          <option value="">Chọn khoá (tùy chọn)</option>
          {(courses || []).map((c: Course) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={classCode} onChange={(e) => setClassCode(e.target.value)} className="w-full border-gray-300 p-2 border rounded-md">
          <option value="">Chọn lớp (tùy chọn)</option>
          {(classes || []).map((c: ClassInfo) => <option key={c.classCode} value={c.classCode}>{c.classCode}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Tags (phân tách bởi dấu phẩy ,)</label>
        <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="VD: grammar, link, external" className="w-full border-gray-300 p-2 border rounded-md" />
      </div>
      <div className="flex justify-end gap-3 pt-4 border-t mt-4">
        <button type="button" onClick={onCancel} className="px-4 py-2 border rounded-lg bg-gray-100 font-semibold text-gray-700 hover:bg-gray-200">Hủy</button>
        <button type="submit" disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-blue-300">{saving ? "Đang lưu..." : "Tạo Link"}</button>
      </div>
    </form>
  );
}

function ResourcePreview({ resource }: { resource: Resource }) {
  const url = resource.url || "";
  const type = (resource.type || "").toLowerCase();

  if (!url || url === DATA_URI_PLACEHOLDER) return <div className="p-8 text-center text-gray-600">Không có nội dung để xem trước.</div>;
  
  if (type.includes("pdf") || url.toLowerCase().endsWith(".pdf")) {
    return (
      <div>
        <iframe title={resource.title} src={url} className="w-full h-[70vh] border rounded-md" />
        <div className="mt-3 text-sm text-gray-600 text-center">
          Nếu không thể hiển thị, hãy <a className="text-blue-600 underline font-medium" href={url} target="_blank" rel="noreferrer">mở trong tab mới</a>.
        </div>
      </div>
    );
  }
  if (type.includes("image") || url.match(/\.(png|jpg|jpeg|gif|webp|svg)$/i)) {
    return <img src={url} alt={resource.title} className="max-w-full max-h-[70vh] object-contain mx-auto" onError={(e)=> { (e.currentTarget as HTMLImageElement).src = DATA_URI_PLACEHOLDER; }} />;
  }
  if (type.includes("video") || url.match(/\.(mp4|webm|ogg)$/i)) {
    return <video controls src={url} className="w-full max-h-[70vh] rounded-md" />;
  }

  return (
    <div className="p-8 text-center">
      <p className="mb-4 text-gray-700">Không thể xem trước loại tài nguyên này.</p>
      <a className="inline-block px-6 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700" href={url} target="_blank" rel="noreferrer">Mở liên kết</a>
    </div>
  );
}

function EditResourceForm({ resource, onSaved, onCancel }: any) {
  const [title, setTitle] = useState(resource.title || "");
  const [description, setDescription] = useState(resource.description || "");
  const [saving, setSaving] = useState(false);

  const save = async (e: any) => {
    e.preventDefault();
    setSaving(true);
    try {
      await resourcesService.updateResource(resource.id, { title, description });
      onSaved && onSaved();
    } catch (err) {
      console.error(err);
      alert("Lưu thất bại. Vui lòng thử lại.");
    } finally { setSaving(false); }
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề*</label>
        <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border-gray-300 p-2 border rounded-md" />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="w-full border-gray-300 p-2 border rounded-md" rows={4}/>
      </div>
      <div className="flex justify-end gap-3 pt-4 border-t mt-4">
        <button type="button" onClick={onCancel} className="px-4 py-2 border rounded-lg bg-gray-100 font-semibold text-gray-700 hover:bg-gray-200">Hủy</button>
        <button type="submit" disabled={saving} className="px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 disabled:bg-green-300">{saving ? "Đang lưu..." : "Lưu thay đổi"}</button>
      </div>
    </form>
  );
}