// src/components/dashboard/MonthlyTimetableView.tsx
import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Dot } from "lucide-react";
import { ClassInfo } from "../../types";
import { ScheduleParser } from "../../types";

interface MonthlyTimetableViewProps {
  classes: ClassInfo[];
}

export const MonthlyTimetableView = ({ classes }: MonthlyTimetableViewProps) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const today = new Date();

  const { daysInMonth, firstDayOfMonth } = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    // ✅ FIX HERE: Thêm câu lệnh 'return'
    return {
      daysInMonth: new Date(year, month + 1, 0).getDate(),
      firstDayOfMonth: new Date(year, month, 1)
    };
  }, [currentDate]);
  
  const calendarGrid = useMemo(() => {
    const grid: (Date | null)[] = [];
    const startingDay = firstDayOfMonth.getDay() === 0 ? 6 : firstDayOfMonth.getDay() - 1;
    for (let i = 0; i < startingDay; i++) grid.push(null);
    for (let i = 1; i <= daysInMonth; i++) grid.push(new Date(currentDate.getFullYear(), currentDate.getMonth(), i));
    // ✅ FIX HERE: Thêm câu lệnh 'return'
    return grid;
  }, [daysInMonth, firstDayOfMonth, currentDate]);

  const scheduleByDay = useMemo(() => {
    const scheduleMap = new Map<number, any[]>();
    classes.forEach(cls => {
      try {
        const parsed = ScheduleParser.parse(cls.schedule);
        if (parsed && parsed.days) {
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

  const changeMonth = (amount: number) => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + amount);
      return newDate;
    });
  };
  
  return (
    <div className="bg-white p-4 rounded-xl">
      <div className="flex justify-between items-center mb-4">
        <button onClick={() => changeMonth(-1)} className="p-2 rounded-full hover:bg-gray-100"><ChevronLeft /></button>
        <h3 className="font-semibold text-lg text-gray-800">
          {currentDate.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}
        </h3>
        <button onClick={() => changeMonth(1)} className="p-2 rounded-full hover:bg-gray-100"><ChevronRight /></button>
      </div>
      <div className="grid grid-cols-7 text-center font-bold text-sm text-gray-600 mb-2">
        {['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'].map(d => <div key={d}>{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {calendarGrid.map((day, index) => {
          const isToday = day && day.toDateString() === today.toDateString();
          const isCurrentMonth = day && day.getMonth() === currentDate.getMonth();
          return (
            <div key={index} className={`border rounded-lg p-1.5 h-32 overflow-y-auto text-xs transition-colors ${day ? 'hover:bg-gray-100' : 'bg-gray-50'}`}>
              {day && (
                <>
                  <span className={`flex items-center justify-center w-6 h-6 rounded-full text-sm ${isToday ? 'bg-blue-600 text-white font-bold' : (isCurrentMonth ? 'text-gray-800' : 'text-gray-400')}`}>
                    {day.getDate()}
                  </span>
                  <div className="mt-1 space-y-1">
                    {(scheduleByDay.get(day.getDay()) || []).map(cls => (
                      <div key={cls.classCode} className="flex items-center gap-1 p-1 bg-blue-100 rounded" title={`${cls.classCode} - ${cls.teacher}`}>
                        <Dot className="text-blue-600 flex-shrink-0" size={18}/>
                        <p className="truncate text-blue-900 font-medium">{cls.classCode}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};