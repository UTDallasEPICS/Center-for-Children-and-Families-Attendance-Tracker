import {postToRedcap} from './redcap';
export async function getCheckInParticipants(semester: number, location: number, week: number = 1) {
    const fields = ["record_id", "sem", "chname_reg", "chlname_reg", "chdob_reg", "mphone_reg", "memail_reg", "childatt_checkin"];
    const REG_EVENT = 'week_1_arm_1';
    
    const redcapData = await postToRedcap({
        content: "record",
        action: "export",
        format: "json",
        type: "flat",
        fields: fields.join(","),
        //semester filter logic, semesters are only attached to the first week
        //Implement logic for the adding same time locations but different languages (eg. Praire View and Prairie View Spanish) to the same location filter. This will allow for the same location to be used for multiple languages.
        filterLogic: `[sem] = '${semester}' and [reg_site] = '${location}'`,
        rawOrLabelHeaders: "raw",
        exportSurveyFields: "false",
        exportDataAccessGroups: "false",
        returnFormat: "json",
    });

    return (redcapData as any[]).filter((row) => Number(row.sem) === semester).map((row) => {
        return {
            recordId: String(row.record_id),
            sem: Number(row.sem),
            name: `${row.chname_reg} ${row.chlname_reg}`,
            dob: row.chdob_reg,
            phone: row.mphone_reg,
            email: row.memail_reg,
        };
    });
}