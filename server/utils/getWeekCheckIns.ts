import { postToRedcap } from './redcap';

/** Returns the record IDs of everyone with a check-in for the given week. */
export async function getWeekCheckIns(week: number): Promise<Set<string>> {
    const redcapData = await postToRedcap({
        content: "record",
        action: "export",
        format: "json",
        type: "flat",
        fields: ["record_id", "week_checkin"].join(","),
        filterLogic: `[week_checkin] = ${week}`,
        rawOrLabel: "raw",
        rawOrLabelHeaders: "raw",
        exportSurveyFields: "false",
        exportDataAccessGroups: "false",
        returnFormat: "json",
    });

    return new Set(
        (redcapData as any[])
            .filter((row) => Number(row.week_checkin) === week)
            .map((row) => String(row.record_id)),
    );
}