import type { ScheduleBreak } from "@/db/queries/schedule";
import { REFERENCE_NOW } from "@/domain/clock";
import { FillBar } from "./fill-bar";
import { formatTime } from "./format";

export function DayView({ breaks }: { breaks: ScheduleBreak[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-zinc-500">
          <tr>
            <th scope="col" className="py-2 pr-4 font-medium">
              Time
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              Programme
            </th>
            <th scope="col" className="hidden py-2 pr-4 font-medium sm:table-cell">
              Genre
            </th>
            <th scope="col" className="py-2 font-medium">
              Booked
            </th>
          </tr>
        </thead>
        <tbody>
          {breaks.map((adBreak) => {
            const aired = adBreak.startsAt <= REFERENCE_NOW;
            return (
              <tr
                key={adBreak.id}
                className="border-t border-zinc-200 dark:border-zinc-800"
              >
                <td className="py-2 pr-4 font-mono tabular-nums">
                  <span className={aired ? "text-zinc-400" : undefined}>
                    {formatTime(adBreak.startsAt)}
                  </span>
                  {aired && (
                    <span className="block text-xs text-zinc-500 sm:ml-2 sm:inline">
                      aired
                    </span>
                  )}
                </td>
                <td className="py-2 pr-4">{adBreak.programmeTitle}</td>
                <td className="hidden py-2 pr-4 text-zinc-500 sm:table-cell">
                  {adBreak.genre}
                </td>
                <td className="py-2">
                  <FillBar
                    booked={adBreak.bookedSeconds}
                    capacity={adBreak.capacitySeconds}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
