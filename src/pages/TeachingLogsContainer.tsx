// frontend/src/pages/TeachingLogsContainer.tsx
import React, { useEffect, useState } from "react";
import {TeachingLogsPage} from "../components/dashboard/TeachingLogsPage";
import { fetchTeachingLogs, createTeachingLog, updateTeachingLog, deleteTeachingLog } from "../services/teachingLogs";
import { getClasses } from "../services/academic";     // <-- note getClasses
import { getEmployees } from "../services/employeeService"; // <-- named export

const TeachingLogsContainer: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<any>(null);
  const [filters, setFilters] = useState({ teacherId: "", classCode: "", month: "", q: "", page: 1, limit: 20 });
  const [classes, setClasses] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const cls = await getClasses();
        setClasses(cls || []);

        // Fetch employees to build teacher list (so we have correct IDs)
        const emps = await getEmployees();
        // emps may be array of objects { id, name, ... }
        const teacherList = Array.isArray(emps)
          ? emps.map((e: any) => ({ id: e.id, name: e.name }))
          : [];
        setTeachers(teacherList);
      } catch (err) {
        console.warn("Error loading classes or employees:", err);
      }
    })();
  }, []);

  useEffect(() => {
    loadLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const params: any = { page: filters.page, limit: filters.limit };
      if (filters.teacherId) params.teacherId = filters.teacherId;
      if (filters.classCode) params.classCode = filters.classCode;
      if (filters.month) params.month = filters.month;
      if (filters.q) params.q = filters.q;
      const res = await fetchTeachingLogs(params);
      setLogs(res.data || res); // support both {data,meta} or plain array
      setMeta(res.meta || res.meta || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (payload: any) => {
    // Defensive: ensure teacher_id is an employee id, not a name
    // If UI passed teacherId already (id), ok. If it passed name, try to map to id.
    if (payload.teacher_id && payload.teacher_id.includes(" ")) {
      // treat as name -> find id
      const found = teachers.find((t) => t.name === payload.teacher_id);
      if (found) payload.teacher_id = found.id;
    }

    const created = await createTeachingLog(payload);
    await loadLogs();
    return created;
  };

  const handleUpdate = async (id: string, payload: any) => {
    console.log("Payload for update: ",payload)
    const updated = await updateTeachingLog(id, payload);
    await loadLogs();
    return updated;
  };
  const handleDelete = async (id: string) => {
    await deleteTeachingLog(id);
    await loadLogs();
  };

  return (
    <TeachingLogsPage
      logs={logs}
      loading={loading}
      meta={meta}
      classes={classes}
      teachers={teachers}
      filters={filters}
      setFilters={setFilters}
      onCreate={handleCreate}
      onUpdate={handleUpdate}
      onDelete={handleDelete}
    />
  );
};

export default TeachingLogsContainer;
