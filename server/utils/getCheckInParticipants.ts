import { postToRedcap } from "./redcap"

/** Registration fields (`sem`, `reg_site`) live on week 1 only. */
const REGISTRATION_EVENT = "week_1_arm_1"

export async function getCheckInParticipants(semester: number, location: number) {
    const fields = [
        "record_id",
        "sem",
        "reg_site",
        "chname_reg",
        "chlname_reg",
        "chdob_reg",
        "mphone_reg",
        "memail_reg",
        "childatt_checkin",
    ]

    const redcapData = await postToRedcap({
        content: "record",
        action: "export",
        format: "json",
        type: "flat",
        events: REGISTRATION_EVENT,
        fields: fields.join(","),
        filterLogic: `[sem] = '${semester}' and [reg_site] = '${location}'`,
        rawOrLabel: "raw",
        rawOrLabelHeaders: "raw",
        exportSurveyFields: "false",
        exportDataAccessGroups: "false",
        returnFormat: "json",
    })

    if (!Array.isArray(redcapData)) {
        throw createError({
            statusCode: 502,
            statusMessage: "REDCap participant export returned an unexpected response",
        })
    }

    return redcapData.filter((row) => Number(row.sem) === semester).map((row) => {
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