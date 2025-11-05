// src/components/dashboard/WeeklyTimetableView.tsx
import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Clock, User } from "lucide-react";
import { ClassInfo } from "../../types";
import { ScheduleParser } from "../../types";

interface WeeklyTimetableViewProps {
  classes: ClassInfo[];
}

export const WeeklyTimetableView = ({ classes }: WeeklyTimetableViewProps) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const weekDays = useMemo(() => {
    const startOfWeek = new Date(currentDate);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
    startOfWeek.setDate(diff);
    
    // ✅ FIX HERE: Thêm câu lệnh 'return'
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      return d;
    });
  }, [currentDate]);

  const scheduleByDay = useMemo(() => {
    const scheduleMap = new Map<number, any[]>();
    classes.forEach(cls => {
      try {
        const parsed = ScheduleParser.parse(cls.schedule);
        if(parsed && parsed.days){
          parsed.days.forEach(dayIndex => {
            if (!scheduleMap.has(dayIndex)) scheduleMap.set(dayIndex, []);
            scheduleMap.get(dayIndex)?.push(cls);
          });
        }
      } catch (e) { /* Bỏ qua */ }
    });
    // ✅ FIX HERE: Thêm câu lệnh 'return'
    return scheduleMap;
  }, [classes]);

  const changeWeek = (amount: number) => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setDate(prev.getDate() + amount * 7);
      return newDate;
    });
  };
  
  const formatTime = (minutes: number) => {
      if (isNaN(minutes)) return '';
      const hours = Math.floor(minutes/60).toString().padStart(2,'0');
      const mins = (minutes%60).toString().padStart(2,'0');
      return `${hours}:${mins}`;
  }

  return (
    <div className="bg-white p-4 rounded-xl">
      <div className="flex justify-between items-center mb-4">
        <button onClick={() => changeWeek(-1)} className="p-2 rounded-full hover:bg-gray-100"><ChevronLeft /></button>
        <h3 className="font-semibold text-lg text-gray-800 text-center">
          {weekDays && weekDays.length > 0 ? (
             `Tuần: ${weekDays[0].toLocaleDateString('vi-VN', {day: '2-digit', month: '2-digit'})} - ${weekDays[6].toLocaleDateString('vi-VN', {day: '2-digit', month: '2-digit', year: 'numeric'})}`
          ) : ''}
        </h3>
        <button onClick={() => changeWeek(1)} className="p-2 rounded-full hover:bg-gray-100"><ChevronRight /></button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
        {weekDays.map(day => (
          <div key={day.toISOString()} className="bg-gray-50 p-2 rounded-lg min-h-[200px] border">
            <h4 className="font-bold text-center text-gray-700">{day.toLocaleDateString('vi-VN', { weekday: 'long' })}</h4>
            <p className="text-center text-sm text-gray-500 mb-2">{day.toLocaleDateString('vi-VN', { day: '2-digit' })}</p>
            <div className="space-y-2">
              {(scheduleByDay.get(day.getDay()) || []).sort((a,b) => {
                  try {
                      return (ScheduleParser.parse(a.schedule)?.timeRange.start || 0) - (ScheduleParser.parse(b.schedule)?.timeRange.start || 0);
                  } catch { return 0; }
              }).map(cls => {
                  let parsedTimeRange;
                  try { parsedTimeRange = ScheduleParser.parse(cls.schedule)?.timeRange; } catch { parsedTimeRange = null; }
                  return (
                    <div key={cls.classCode} className="bg-blue-100 text-blue-900 p-2 rounded-md shadow-sm text-xs">
                        {parsedTimeRange && <p className="font-bold flex items-center gap-1"><Clock size={12}/> {formatTime(parsedTimeRange.start)} - {formatTime(parsedTimeRange.end)}</p>}
                        <p className="font-semibold mt-1">{cls.classCode}</p>
                        <p className="text-blue-700 flex items-center gap-1"><User size={12}/> {cls.teacher}</p>
                    </div>
                  );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};