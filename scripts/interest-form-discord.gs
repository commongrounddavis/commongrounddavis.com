/**
 * Common Ground Davis automations. Lives in the Interest Form's Apps Script project.
 *
 * 1. Tells Discord about each new application, and retries until Discord accepts it.
 * 2. Copies people to the Member List once they are Accepted. From then on, the Member List is the
 *    source of truth. The applications sheet only tracks people we haven't accepted yet.
 * 3. Keeps the graduation years on the form up to date.
 * 4. Runs the "Sort by" and "Quarter" dropdowns on the Members tab.
 *
 * No answers are ever posted on Discord (constitution, Article IV, section 3).
 *
 * Script Properties:
 *   DISCORD_WEBHOOK_URL  the Discord webhook. Never paste it into this file.
 *   MEMBER_SHEET_ID      the "Member List and Attendance" file ID.
 *   WARNING_LOG_ID, SPENDING_LOG_ID, INTERVIEW_NOTES_ID   the other officer sheets' file IDs.
 */

var RED = 0xdc2626;
var GREEN = 0x16a34a;
var APPLICATION_SHEET_NAME = "Form Responses 1";
var CALL_DEADLINE_DAYS = 7;
var JOIN_DEADLINE_DAYS = 7;

/* ---------- Discord ---------- */

/** Runs on every form submission. */
function onFormSubmit(e) {
  catchUp();
}

/**
 * Posts every application Discord doesn't have yet. Runs on each submission and every
 * 10 minutes, so a message that Discord refuses is sent again instead of being lost.
 */
function catchUp() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    var properties = PropertiesService.getScriptProperties();
    var form = FormApp.getActiveForm();
    var responses = form.getResponses();
    markNewApplications_();
    for (var i = 0; i < responses.length; i++) {
      var id = responses[i].getId();
      if (properties.getProperty("posted:" + id)) continue;
      var application = {
        number: i + 1,
        email: responses[i].getRespondentEmail(),
        appliedOn: day_(responses[i].getTimestamp()),
        callBy: day_(addDays_(responses[i].getTimestamp(), CALL_DEADLINE_DAYS)),
        reachedOut: false,
        status: "New",
      };
      var message = callDiscord_("post", "?wait=true", messageFor_(application));
      if (!message) return;
      application.messageId = message.id;
      properties.setProperty("posted:" + id, "1");
      properties.setProperty("application:" + emailKey_(application.email), JSON.stringify(application));
    }
    updateOldMessages_(properties);
  } finally {
    lock.releaseLock();
  }
}

/** Retries any change that Discord refused earlier. */
function updateOldMessages_(properties) {
  var saved = properties.getProperties();
  Object.keys(saved).forEach(function (key) {
    if (key.indexOf("application:") !== 0) return;
    var application = JSON.parse(saved[key]);
    if (!application.outOfDate) return;
    if (!callDiscord_("patch", "/messages/" + application.messageId, messageFor_(application))) return;
    application.outOfDate = false;
    properties.setProperty(key, JSON.stringify(application));
  });
}

function messageFor_(application) {
  var reachedOut = application.reachedOut
    ? "**Reached out: YES**" + (application.lastContacted ? " (" + application.lastContacted + ")" : "")
    : "**Reached out: NO.** Email them today. The intro call is due by " + application.callBy + ".";
  var form = FormApp.getActiveForm();
  var sheet = applicationSheet_();
  var row = applicationRow_(sheet, application.email);
  var answers = "https://docs.google.com/spreadsheets/d/" + form.getDestinationId() + "/edit?gid=" + sheet.getSheetId() +
    "#gid=" + sheet.getSheetId() + (row ? "&range=A" + row + ":" + letter_(sheet.getLastColumn()) + row : "");
  var links = [
    "[Open this person's answers](" + answers + ")",
    "[See it in Google Forms](https://docs.google.com/forms/d/" + form.getId() + "/edit#responses): Individual tab, response " + application.number,
  ];
  if (application.status === "Accepted") {
    links.unshift("[Now tracked in the Member List](https://docs.google.com/spreadsheets/d/" + memberFile_().getId() + "/edit)");
  }
  return {
    embeds: [
      {
        title: "New application #" + application.number,
        color: application.reachedOut ? GREEN : RED,
        description: [reachedOut, "Status: " + application.status, "Applied: " + application.appliedOn, ""].concat(links).join("\n"),
      },
    ],
  };
}

/** The newest row with this email, or 0. */
function applicationRow_(sheet, email) {
  if (!email || sheet.getLastRow() < 2) return 0;
  var emails = sheet.getRange(1, columns_(sheet, 1)["Email Address"], sheet.getLastRow(), 1).getValues();
  for (var row = emails.length; row >= 2; row--) {
    if (emailKey_(emails[row - 1][0]) === emailKey_(email)) return row;
  }
  return 0;
}

/**
 * Calls the webhook. Returns null if it still fails, and catchUp tries again later.
 * Discord often answers 429 (too many requests), because it limits server addresses that all
 * Google scripts share. Another try usually goes out from a different address, so a long wait
 * that Discord asks for is cut to 20 seconds.
 */
function callDiscord_(method, path, body) {
  var webhook = PropertiesService.getScriptProperties().getProperty("DISCORD_WEBHOOK_URL");
  if (!webhook) throw new Error("Set the Script Property DISCORD_WEBHOOK_URL.");
  for (var attempt = 0; attempt < 6; attempt++) {
    var waitSeconds = Math.pow(2, attempt);
    try {
      var options = { method: method, contentType: "application/json", muteHttpExceptions: true };
      if (body) options.payload = JSON.stringify(body);
      var response = UrlFetchApp.fetch(webhook.trim() + path, options);
      var code = response.getResponseCode();
      if (code >= 200 && code < 300) return JSON.parse(response.getContentText() || "{}");
      console.warn("Discord answered " + code + " on attempt " + (attempt + 1));
      if (code !== 429 && code < 500) {
        console.error(response.getContentText().slice(0, 300));
        return null;
      }
      var headers = response.getHeaders();
      waitSeconds = Math.max(waitSeconds, Number(headers["Retry-After"] || headers["retry-after"]) || 0);
    } catch (error) {
      console.warn("Could not reach Discord on attempt " + (attempt + 1));
    }
    Utilities.sleep(Math.min(waitSeconds, 20) * 1000);
  }
  return null;
}

/** Sends a sample message, marks it as reached out, then deletes it. */
function testDiscord() {
  var sample = { number: 0, email: "", appliedOn: day_(new Date()), callBy: day_(addDays_(new Date(), 7)), reachedOut: false, status: "TEST, ignore" };
  var message = callDiscord_("post", "?wait=true", messageFor_(sample));
  if (!message) throw new Error("Discord did not accept the test message.");
  console.log("Posted");
  sample.reachedOut = true;
  sample.lastContacted = day_(new Date());
  if (!callDiscord_("patch", "/messages/" + message.id, messageFor_(sample))) throw new Error("Could not update the message.");
  console.log("Updated");
  Utilities.sleep(15000);
  callDiscord_("delete", "/messages/" + message.id);
  console.log("Deleted. Discord works.");
}

/* ---------- Applications sheet ---------- */

function applicationSheet_() {
  return SpreadsheetApp.openById(FormApp.getActiveForm().getDestinationId()).getSheetByName(APPLICATION_SHEET_NAME);
}

/** A new application starts as "NO" and "New", so it can't be missed. */
function markNewApplications_() {
  var sheet = applicationSheet_();
  if (sheet.getLastRow() < 2) return;
  var columns = columns_(sheet, 1);
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
  rows.forEach(function (row, index) {
    if (!row[columns["Email Address"] - 1]) return;
    if (!row[columns["Reached out?"] - 1]) sheet.getRange(index + 2, columns["Reached out?"]).setValue("NO");
    if (!row[columns["Status"] - 1]) sheet.getRange(index + 2, columns["Status"]).setValue("New");
  });
}

/** Runs when an officer edits the applications sheet. */
function onApplicationsEdit(e) {
  var sheet = e.range.getSheet();
  if (sheet.getName() !== APPLICATION_SHEET_NAME || e.range.getRow() < 2) return;
  var columns = columns_(sheet, 1);
  var firstColumn = e.range.getColumn();
  var lastColumn = e.range.getLastColumn();
  var touched = ["Reached out?", "Status", "Last messaged on", "Intro call done?"].some(function (name) {
    return columns[name] >= firstColumn && columns[name] <= lastColumn;
  });
  if (!touched) return;

  for (var row = e.range.getRow(); row <= e.range.getLastRow(); row++) {
    var person = record_(sheet, row, columns);
    if (!person["Email Address"]) continue;
    if (person["Reached out?"] === "YES" && !person["Last messaged on"]) {
      person["Last messaged on"] = day_(new Date());
      sheet.getRange(row, columns["Last messaged on"]).setValue(person["Last messaged on"]);
    }
    if (person["Status"] === "Accepted" && person["Intro call done?"] !== "Yes") {
      e.source.toast(person["Name"] + " has no intro call marked. The constitution requires one before we accept someone (Article IV, section 2).", "Check this", 20);
    } else if (person["Status"] === "Accepted") {
      e.source.toast(person["Name"] + " is now on the Member List as Pending. Track them there from now on.", "Done", 15);
    }
    if (person["Status"] === "Call booked" || person["Intro call done?"] === "Yes") addInterview_(person);
    if (person["Status"] === "Accepted") saveMember_(person);
    updateDiscord_(person);
  }
}

function updateDiscord_(person) {
  var properties = PropertiesService.getScriptProperties();
  var key = "application:" + emailKey_(person["Email Address"]);
  var saved = properties.getProperty(key);
  if (!saved) return;
  var application = JSON.parse(saved);
  application.reachedOut = person["Reached out?"] === "YES";
  application.lastContacted = text_(person["Last messaged on"]);
  application.status = person["Status"] || "New";
  application.outOfDate = !callDiscord_("patch", "/messages/" + application.messageId, messageFor_(application));
  properties.setProperty(key, JSON.stringify(application));
}

/* ---------- Member list ---------- */

var MEMBERS = "Members";
var HEADER_ROW = 2;
var SOURCE_ROW = 3;
var FIRST_ROW = 4;
var LAST_ROW = 200;
/** The latest quarter is always in this column of the Members tab. Older ones are to its right. */
var QUARTER_COLUMN = 5;
var MEETINGS = 12;
var DATE_BOX = "Type yyyy-mm-dd";
var QUARTER = /^(Winter|Spring|Fall) \d{4}$/;
var ROLES = ["Co-President", "Financial Officer", "Press Officer"];
var SORT_CHOICES = ["Officers first", "Active first", "First accepted", "A to Z"];

/** First day of each quarter, from registrar.ucdavis.edu. Add the next year's dates when they come out. */
var QUARTER_STARTS = { "Fall 2026": "2026-09-21", "Winter 2027": "2027-01-04", "Spring 2027": "2027-03-25" };

function memberFile_() {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty("MEMBER_SHEET_ID"));
}

/**
 * Copies an accepted applicant onto the Members tab as Pending. Someone who lapsed or left and was
 * accepted again gets their old row back. A Pending person or a Member is left alone.
 */
function saveMember_(person) {
  var file = memberFile_();
  var sheet = file.getSheetByName(MEMBERS);
  var columns = columns_(sheet, HEADER_ROW);
  var rows = sheet.getRange(FIRST_ROW, 1, LAST_ROW - FIRST_ROW + 1, sheet.getLastColumn()).getValues();
  var target = 0;
  var emptyRow = 0;
  rows.forEach(function (row, index) {
    if (!row[0] && !emptyRow) emptyRow = FIRST_ROW + index;
    if (row[0] && emailKey_(row[columns["Email"] - 1]) === emailKey_(person["Email Address"])) target = FIRST_ROW + index;
  });
  if (target) {
    var status = rows[target - FIRST_ROW][columns["Status"] - 1];
    if (status === "Pending" || status === "Member") return;
    sheet.getRange(target, columns["Joined AggieLife on"]).clearContent();
  }
  target = target || emptyRow;
  if (!target) throw new Error("The Members tab is full. Raise LAST_ROW.");
  var values = {
    "Name": person["Name"],
    "Status": "Pending",
    "Must clear pending items by": day_(addDays_(new Date(), JOIN_DEADLINE_DAYS)),
    "Accepted on": day_(new Date()),
    "Last messaged on": text_(person["Last messaged on"]),
    "Email": person["Email Address"],
    "Applied on": text_(person["Timestamp"]),
    "Graduation year": person[GRADUATION_QUESTION],
    "Major": person["Major"],
    "Political lean": person["Political Lean"],
    "Why they joined": person["Why CGD?"],
    "Time commitments": person["Time Commitments"],
    "How they heard about us": person["How'd you hear about us?"],
    "Anything else": person["Anything Else?"],
  };
  Object.keys(values).forEach(function (name) {
    if (values[name]) sheet.getRange(target, columns[name]).setValue(values[name]);
  });
  SpreadsheetApp.flush();
  addToAttendance_(file, person["Name"]);
  writeEmailChecks_(sheet);
}

/** Becoming a member: record the day, and clear the deadline. */
function stampJoined_(sheet, row, columns) {
  var joined = sheet.getRange(row, columns["Joined AggieLife on"]);
  if (!joined.getValue()) joined.setValue(day_(new Date()));
  sheet.getRange(row, columns["Must clear pending items by"]).clearContent();
}

function addToAttendance_(file, name) {
  var latest = latestQuarter_(file.getSheetByName(MEMBERS));
  var sheet = file.getSheetByName(latest);
  var names = sheet.getRange(3, 1, LAST_ROW - 2, 1).getValues();
  for (var i = 0; i < names.length; i++) {
    if (names[i][0] === name) return;
    if (!names[i][0]) {
      sheet.getRange(3 + i, 1).setValue(name);
      return;
    }
  }
}

/** Runs when an officer edits the member list or an attendance tab. */
function onMembersEdit(e) {
  var sheet = e.range.getSheet();
  var firstColumn = e.range.getColumn();
  var lastColumn = e.range.getLastColumn();
  if (QUARTER.test(sheet.getName())) {
    if (e.range.getRow() <= 2 && lastColumn >= 6) fillDateBoxes_(sheet);
    if (e.range.getLastRow() > 2 && firstColumn <= 5 && lastColumn >= 2) writeAttendanceFormulas_(sheet);
    return;
  }
  if (sheet.getName() !== MEMBERS) return;

  var cell = e.range.getA1Notation();
  if (cell === "B1") return sortMembers();
  if (cell === "D1") {
    if (String(e.range.getValue()).indexOf("Start ") !== 0) return;
    var result = startNewQuarter_(e.source);
    sheet.getRange("D1").setValue(latestQuarter_(sheet));
    e.source.toast(result, "New quarter", 15);
    return;
  }
  if (e.range.getLastRow() < FIRST_ROW) return;

  var headers = sheet.getRange(HEADER_ROW, firstColumn, 1, lastColumn - firstColumn + 1).getValues()[0];
  if (headers.some(function (header) { return QUARTER.test(header) || / meeting on$/.test(header) || header === "Discord ping" || header === "Pending items"; })) {
    writeMemberFormulas_(sheet);
  }
  var columns = columns_(sheet, HEADER_ROW);
  if (headers.indexOf("Current role") >= 0) {
    Object.keys(LOGS).forEach(function (property) {
      var log = logFile_(property);
      if (log) writeOfficers_(log);
    });
  }
  if (["Name", "Status", "Email", "Email verified by"].some(function (name) { return headers.indexOf(name) >= 0; })) writeEmailChecks_(sheet);
  if (headers.indexOf("Email") >= 0) {
    e.source.toast("Only use an email from their signed-in application or from AggieLife. Any other source, like Discord or a text, is unverified.", "Check this email", 20);
  }
  for (var row = Math.max(e.range.getRow(), FIRST_ROW); row <= e.range.getLastRow(); row++) {
    var person = record_(sheet, row, columns);
    if (!person["Name"]) continue;
    if (headers.indexOf("Name") >= 0) {
      if (e.oldValue) renameInAttendance_(e.source, e.oldValue, person["Name"]);
      addToAttendance_(e.source, person["Name"]);
    }
    if (headers.indexOf("Status") >= 0 && person["Status"] === "Member") {
      stampJoined_(sheet, row, columns);
      e.source.toast("Is " + person["Name"] + " on AggieLife with exactly " + person["Email"] + "? If not, set them back to Pending, and don't validate them there.", "Check this", 20);
    }
  }
}

function renameInAttendance_(file, oldName, newName) {
  file.getSheets().forEach(function (sheet) {
    if (!QUARTER.test(sheet.getName())) return;
    var names = sheet.getRange(3, 1, LAST_ROW - 2, 1).getValues();
    names.forEach(function (row, index) {
      if (row[0] === oldName) sheet.getRange(3 + index, 1).setValue(newName);
    });
  });
}

/**
 * We only trust an email from the signed-in Google Form or from AggieLife, where people join with
 * their own account. We need it to know who someone is, for example in a conduct case.
 */
function writeEmailChecks_(sheet) {
  var applications = applicationSheet_();
  var emailColumn = columns_(applications, 1)["Email Address"];
  var applied = applications.getRange(2, emailColumn, Math.max(applications.getLastRow() - 1, 1), 1).getValues()
    .map(function (row) { return emailKey_(row[0]); });
  var columns = columns_(sheet, HEADER_ROW);
  var values = sheet.getRange(FIRST_ROW, 1, LAST_ROW - FIRST_ROW + 1, sheet.getLastColumn()).getValues();
  sheet.getRange(FIRST_ROW, columns["Email verified by"], values.length, 1).setValues(values.map(function (row) {
    if (!row[columns["Name"] - 1]) return [""];
    var email = emailKey_(row[columns["Email"] - 1]);
    var proof = [];
    if (email && applied.indexOf(email) >= 0) proof.push("Application");
    if (email && row[columns["Status"] - 1] === "Member") proof.push("AggieLife");
    return [proof.length ? proof.join(" and ") : "NOT VERIFIED"];
  }));
}

/** Sorts by the choice in B1. Formulas are left out of the sort and written again after it. */
function sortMembers() {
  var sheet = memberFile_().getSheetByName(MEMBERS);
  var choice = sheet.getRange("B1").getValue() || SORT_CHOICES[0];
  var columns = columns_(sheet, HEADER_ROW);
  var latest = latestQuarter_(sheet);
  var range = sheet.getRange(FIRST_ROW, 1, LAST_ROW - FIRST_ROW + 1, sheet.getLastColumn());
  var values = range.getValues();
  var people = values.filter(function (row) { return row[0]; });
  var value = function (row, name) { return String(text_(row[columns[name] - 1])); };
  var rank = {
    "Officers first": function (row) {
      var role = value(row, "Current role");
      return role === "Co-President" ? 0 : role ? 1 : value(row, "Status") === "Member" ? 2 : value(row, "Status") === "Pending" ? 3 : 4;
    },
    "Active first": function (row) {
      return value(row, latest).indexOf("Active") === 0 ? 0 : value(row, "Status") === "Member" ? 1 : value(row, "Status") === "Pending" ? 2 : 3;
    },
    "First accepted": function () { return 0; },
    "A to Z": function () { return 0; },
  }[choice];
  people.sort(function (a, b) {
    var difference = rank(a) - rank(b);
    if (difference) return difference;
    if (choice === "Officers first") {
      var byRoleDate = (value(a, "In role since") || "9999").localeCompare(value(b, "In role since") || "9999");
      if (byRoleDate) return byRoleDate;
    }
    if (choice !== "A to Z") {
      var byDate = (value(a, "Accepted on") || "9999").localeCompare(value(b, "Accepted on") || "9999");
      if (byDate) return byDate;
      return value(a, "Name").split(" ").pop().localeCompare(value(b, "Name").split(" ").pop());
    }
    return value(a, "Name").localeCompare(value(b, "Name"));
  });
  var width = values[0].length;
  while (people.length < values.length) people.push(new Array(width).fill(""));
  var checks = range.getDataValidations();
  range.clearDataValidations();
  range.setValues(people.map(function (row) {
    return row.map(function (cell, index) { return index + 1 === columns["Discord user ID"] ? String(cell) : cell; });
  }));
  range.setDataValidations(checks);
  writeMemberFormulas_(sheet);
}

/** Adds the next quarter's attendance tab and its column on the Members tab. */
function startNewQuarter_(file) {
  var members = file.getSheetByName(MEMBERS);
  var latest = latestQuarter_(members);
  var next = nextQuarter_(latest);
  var old = file.getSheetByName(latest);
  var logged = old.getRange(3, 3, LAST_ROW - 2, 1).getValues().some(function (row) { return Number(row[0]) > 0; });
  if (!logged) return latest + " has no attendance yet, so " + next + " was not started.";

  members.insertColumnBefore(QUARTER_COLUMN);
  members.getRange(HEADER_ROW, QUARTER_COLUMN).setValue(next);
  styleMembers_(members);
  writeMemberFormulas_(members);

  var sheet = file.insertSheet(next, 1);
  var names = members.getRange(FIRST_ROW, 1, LAST_ROW - FIRST_ROW + 1, 2).getValues()
    .filter(function (row) { return row[0] && (row[1] === "Member" || row[1] === "Pending"); })
    .map(function (row) { return [row[0]]; });
  buildAttendance_(sheet, QUARTER_STARTS[next] || "", names);
  file.setActiveSheet(members);
  return QUARTER_STARTS[next]
    ? next + " is ready."
    : next + " is ready. Put its first day in cell B1 of the " + next + " tab (see registrar.ucdavis.edu).";
}

function nextQuarter_(quarter) {
  var parts = quarter.split(" ");
  if (parts[0] === "Winter") return "Spring " + parts[1];
  if (parts[0] === "Spring") return "Fall " + parts[1];
  return "Winter " + (Number(parts[1]) + 1);
}

function latestQuarter_(members) {
  return members.getRange(HEADER_ROW, QUARTER_COLUMN).getValue();
}

/**
 * Active members follow the constitution, Article IV, section 6: 2 or more meetings this
 * quarter, or active last quarter during the first 3 weeks of this one.
 */
function writeMemberFormulas_(sheet) {
  var headers = sheet.getRange(HEADER_ROW, 1, 1, sheet.getLastColumn()).getValues()[0];
  headers.forEach(function (header, index) {
    var column = letter_(index + 1);
    var older = letter_(index + 2);
    var formulas = [];
    for (var row = FIRST_ROW; row <= LAST_ROW; row++) {
      if (header === "Discord ping") formulas.push(['=IF($' + letter_(headers.indexOf("Discord user ID") + 1) + row + '="","","<@"&$' + letter_(headers.indexOf("Discord user ID") + 1) + row + '&">")']);
      if (header === "Pending items") formulas.push([nextStepFormula_(headers, row)]);
      if (QUARTER.test(header)) formulas.push([activeFormula_(column, older, row)]);
      if (header === "First meeting on") formulas.push([meetingDateFormula_(column, row, "MIN", "D")]);
      if (header === "Latest meeting on") formulas.push([meetingDateFormula_(column, row, "MAX", "E")]);
    }
    if (formulas.length) sheet.getRange(FIRST_ROW, index + 1, formulas.length, 1).setFormulas(formulas);
  });
}

function activeFormula_(column, older, row) {
  var tab = "INDIRECT(\"'\"&" + column + "$2&\"'!";
  return '=IF($A' + row + '="","",IF($B' + row + '<>"Member",IFS($B' + row + '="Former","Former member",$B' + row + '="Lapsed","Never joined",TRUE,"Not a member yet"),LET(' +
    'cnt,IFNA(XLOOKUP($A' + row + ',' + tab + 'A:A"),' + tab + 'C:C")),0),' +
    'lastday,IFERROR(' + tab + 'B1")+20,0),' +
    'held,COUNTIF(' + tab + 'F2:Z2"),"<="&TODAY()),' +
    'IF(cnt>=2,"Active: attended "&cnt&" of "&held&" meetings",' +
    'IF(AND(TODAY()<=lastday,REGEXMATCH(TO_TEXT(' + older + row + '),"^Active: attended")),"Active until "&TEXT(lastday,"yyyy-mm-dd")&": active last quarter",' +
    'IF(held=0,"No meetings held yet",IF(held=1,"Not active: only 1 meeting held, needs 2","Not active: attended "&cnt&" of "&held&", needs 2")))))))';
}

/** Pending means approved, but not in yet. Says what is missing, the last day, and when to remove them. */
function nextStepFormula_(headers, row) {
  var discord = "$" + letter_(headers.indexOf("Discord user ID") + 1) + row;
  var deadline = "$" + letter_(headers.indexOf("Must clear pending items by") + 1) + row;
  return '=IF($A' + row + '="","",IFS(' +
    '$B' + row + '="Former","None. Left the club",' +
    '$B' + row + '="Lapsed","None. Did not finish in time, and can reapply",' +
    '$B' + row + '="Member",IF(' + discord + '="","We still need their Discord user ID","None"),' +
    'TRUE,LET(need,IF(' + discord + '="","join Discord, and join AggieLife with their application email","join AggieLife with their application email"),' +
    'IFS(' + deadline + '="","Approved, but still has to "&need&". Set a deadline",' +
    'TODAY()>' + deadline + ',"OVERDUE: did not "&need&". Set Status to Lapsed",' +
    'TRUE,"Approved, but still has to "&need&" ("&(' + deadline + '-TODAY())&" days left)"))))';
}

/** The first (MIN, column D) or latest (MAX, column E) meeting across every attendance tab. */
function meetingDateFormula_(column, row, pick, from) {
  var start = pick === "MIN" ? 99999 : 0;
  return '=IF($A' + row + '="","",LET(m,REDUCE(' + start + ',$B$2:' + column + '$2,LAMBDA(acc,h,IF(REGEXMATCH(TO_TEXT(h),"^(Winter|Spring|Fall) [0-9]{4}$"),' +
    'IFERROR(' + pick + '(acc,DATEVALUE(XLOOKUP($A' + row + ',INDIRECT("\'"&h&"\'!A:A"),INDIRECT("\'"&h&"\'!' + from + ':' + from + '")))),acc),acc))),IF(m=' + start + ',"Not yet",TEXT(m,"yyyy-mm-dd"))))';
}

function buildAttendance_(sheet, firstDay, names) {
  sheet.clear();
  sheet.getRange("B1").setValue(firstDay);
  var headers = ["Name", "Discord user ID", "Meetings attended", "First meeting", "Latest meeting"];
  for (var i = 0; i < MEETINGS; i++) headers.push(DATE_BOX);
  sheet.getRange(2, 1, 1, headers.length).setValues([headers]);
  if (names.length) sheet.getRange(3, 1, names.length, 1).setValues(names);
  writeAttendanceFormulas_(sheet);
  styleAttendance_(sheet);
}

/** Puts the "Type yyyy-mm-dd" hint back into every meeting box without a date. */
function fillDateBoxes_(sheet) {
  var boxes = sheet.getRange(2, 6, 1, MEETINGS);
  boxes.setValues([boxes.getValues()[0].map(function (value) { return value instanceof Date ? value : DATE_BOX; })]);
}

function writeAttendanceFormulas_(sheet) {
  var formulas = [];
  for (var row = 3; row <= LAST_ROW; row++) {
    formulas.push([
      '=IF($A' + row + '="","",IFNA(XLOOKUP($A' + row + ',Members!$A$1:$A$200,INDEX(Members!$1:$200,0,MATCH("Discord user ID",Members!$2:$2,0))),"NOT ON THE MEMBERS TAB"))',
      '=IF($A' + row + '="","",COUNTIF($F' + row + ':$Z' + row + ',"x"))',
      '=IF($A' + row + '="","",IFNA(TEXT(INDEX($F$2:$Z$2,XMATCH("x",$F' + row + ':$Z' + row + ')),"yyyy-mm-dd"),"Not yet"))',
      '=IF($A' + row + '="","",IFNA(TEXT(MAX(FILTER($F$2:$Z$2,$F' + row + ':$Z' + row + '="x")),"yyyy-mm-dd"),"Not yet"))',
    ]);
  }
  sheet.getRange(3, 2, formulas.length, 4).setFormulas(formulas);
}

function styleAttendance_(sheet) {
  var width = 5 + MEETINGS;
  var rows = LAST_ROW - 2;
  sheet.getRange("A1").setValue("First day of quarter");
  sheet.getRange("C1").setFormula('=COUNTIF($F$2:$Z$2,"<="&TODAY())&" meetings held"');
  sheet.getRange("F1").setValue("After each meeting: type its date (yyyy-mm-dd) in the next green box, then put an x next to everyone who came.");
  styleSheet_(sheet, 2, width, [190, 180, 150, 125, 125].concat(new Array(MEETINGS).fill(155)));
  sheet.getRange(1, 1, 1, width).setFontWeight("normal").setFontColor("#444444").setHorizontalAlignment("left");
  sheet.getRange("F1").setWrapStrategy(SpreadsheetApp.WrapStrategy.OVERFLOW);
  sheet.getRange("A1:C1").setFontWeight("bold");
  sheet.getRange("B1").setNumberFormat("yyyy-mm-dd").setBackground("#e8f5e9")
    .setDataValidation(rule_("requireDate", null, "Type the first day of the quarter as a date, like 2027-01-04. Find it on registrar.ucdavis.edu."));
  sheet.getRange(2, 1, 1, width).setBackground(YOU.background);
  sheet.getRange(2, 6, 1, MEETINGS).clearDataValidations();
  fillDateBoxes_(sheet);
  sheet.getRange(2, 2, 1, 4).setBackground(AUTO.background);
  sheet.getRange(3, 2, rows, 4).setBackground("#f3f3f3").setHorizontalAlignment("left");
  sheet.getRange(2, 6, 1, MEETINGS).setNumberFormat('"Meeting "yyyy-mm-dd').setHorizontalAlignment("center")
    .setDataValidation(rule_("formula", '=OR(F2="' + DATE_BOX + '",AND(ISNUMBER(F2),F2>=$B$1,F2<$B$1+95,COUNTIF($F$2:$Z$2,F2)=1))',
      "Type the meeting's date, like 2027-01-07. 1/7/2027 works too. It must be inside this quarter and not already used."));
  sheet.getRange(3, 6, rows, MEETINGS).setHorizontalAlignment("center")
    .setDataValidation(rule_("formula", '=AND(LOWER(F3)="x",ISNUMBER(F$2),$A3<>"")',
      "Type x if they came. The meeting's date must be in row 2 and the person's name in column A first."));
  sheet.getRange(3, 1, rows, 1).setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInRange(sheet.getParent().getSheetByName(MEMBERS).getRange(FIRST_ROW, 1, LAST_ROW - FIRST_ROW + 1, 1), true)
    .setAllowInvalid(false)
    .setHelpText("Pick a valid name from the Members tab. If they aren't on it, check that they're part of Common Ground: everyone we've interviewed and accepted is on the Members tab.")
    .build());
  sheet.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND($A3<>"",COUNTIF($A$3:$A,$A3)>1)').setBackground("#ef9a9a").setRanges([sheet.getRange(3, 1, rows, 1)]).build(),
    startsWith_("NOT ON", "#ef9a9a", [sheet.getRange(3, 2, rows, 1)]),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo("x").setBackground("#c8e6c9").setRanges([sheet.getRange(3, 6, rows, MEETINGS)]).build(),
  ]);
  lock_(sheet, [sheet.getRange(1, 3, 1, width - 2), sheet.getRange("A1"), sheet.getRange(2, 1, 1, 5), sheet.getRange(3, 2, rows, 4)]);
}

/* ---------- Look ---------- */

/** Header colors, the same in every sheet. The handbook explains them. */
var YOU = { background: "#2e7d32", label: "Green: you type" };
var AUTO = { background: "#616161", label: "Grey: auto-fills" };
var FORM = { background: "#5b3e8c", label: "Purple: copied when you Accept them" };

/** name: [who fills it, width, where it comes from] */
var MEMBER_COLUMNS = {
  "Name": [FORM, 170, "Application"],
  "Status": [YOU, 110, "You"],
  "Pending items": [AUTO, 560, "Works itself out from the other columns"],
  "Must clear pending items by": [YOU, 230, "Set to 7 days after accepting"],
  "First meeting on": [AUTO, 150, "Attendance tabs"],
  "Latest meeting on": [AUTO, 150, "Attendance tabs"],
  "Current role": [YOU, 180, "You. Past roles: website"],
  "In role since": [YOU, 175, "You"],
  "Email": [FORM, 220, "Application or AggieLife only"],
  "Email verified by": [AUTO, 210, "Checked against both"],
  "Discord user ID": [YOU, 180, "You, from Discord"],
  "Discord ping": [AUTO, 210, "Made from the Discord user ID"],
  "Last messaged on": [YOU, 150, "You: our last message"],
  "Accepted on": [AUTO, 170, "Day marked Accepted"],
  "Joined AggieLife on": [AUTO, 170, "Day marked Member"],
  "Notes": [YOU, 300, "You"],
  "Applied on": [FORM, 120, "Application"],
  "Graduation year": [FORM, 150, "Application"],
  "Major": [FORM, 240, "Application"],
  "Political lean": [FORM, 250, "Application. Keep private"],
  "Why they joined": [FORM, 300, "Application"],
  "Time commitments": [FORM, 280, "Application"],
  "How they heard about us": [FORM, 210, "Application"],
  "Anything else": [FORM, 260, "Application"],
};

function styleMembers_(sheet) {
  var headers = sheet.getRange(HEADER_ROW, 1, 1, sheet.getLastColumn()).getValues()[0];
  var settings = headers.map(function (header) {
    return MEMBER_COLUMNS[header] || [AUTO, 260, "Counted from the " + header + " tab"];
  });
  styleSheet_(sheet, HEADER_ROW, headers.length, settings.map(function (setting) { return setting[1]; }));
  sheet.getRange(HEADER_ROW, 1, 1, headers.length)
    .setBackgrounds([settings.map(function (setting) { return setting[0].background; })])
    .setNotes([settings.map(function (setting) { return setting[0].label + ". From: " + setting[2] + "."; })]);
  sheet.getRange(SOURCE_ROW, 1, 1, headers.length).setValues([settings.map(function (setting) { return setting[2]; })])
    .setFontStyle("italic").setFontColor("#555555").setBackground("#eeeeee").setFontSize(9);
  sheet.setFrozenRows(SOURCE_ROW);
  headers.forEach(function (header, index) {
    var body = sheet.getRange(FIRST_ROW, index + 1, LAST_ROW - FIRST_ROW + 1, 1);
    body.setHorizontalAlignment("left").setBackground(settings[index][0] === AUTO ? "#f3f3f3" : null);
    if (header === "Discord user ID") body.setNumberFormat("@");
    if (/ on$| since$| by$/.test(header)) body.setNumberFormat("yyyy-mm-dd");
  });

  var sortChoice = sheet.getRange("B1").getValue();
  sheet.getRange(1, 1, 1, sheet.getMaxColumns()).clearContent().clearDataValidations().setBackground(null)
    .setFontColor("#000000").setFontWeight("normal").setHorizontalAlignment("left");
  sheet.getRange("A1").setValue("Sort by:").setFontWeight("bold").setHorizontalAlignment("right");
  sheet.getRange("B1").setDataValidation(list_(SORT_CHOICES)).setValue(SORT_CHOICES.indexOf(sortChoice) < 0 ? SORT_CHOICES[0] : sortChoice).setBackground("#e8f5e9");
  sheet.getRange("C1").setValue("Quarter:").setFontWeight("bold").setHorizontalAlignment("right");
  sheet.getRange("D1").setBackground("#e8f5e9")
    .setDataValidation(list_([latestQuarter_(sheet), "Start " + nextQuarter_(latestQuarter_(sheet))])).setValue(latestQuarter_(sheet));
  [FORM, AUTO, YOU].forEach(function (kind, index) {
    sheet.getRange(1, 5 + index).setValue(kind.label).setBackground(kind.background).setFontColor("#ffffff");
  });

  var status = sheet.getRange(FIRST_ROW, 2, LAST_ROW - FIRST_ROW + 1, 1);
  status.setDataValidation(list_(["Pending", "Member", "Lapsed", "Former"]));
  var dates = ["In role since", "Must clear pending items by", "Last messaged on", "Accepted on", "Joined AggieLife on", "Applied on"];
  headers.forEach(function (header, index) {
    var body = sheet.getRange(FIRST_ROW, index + 1, LAST_ROW - FIRST_ROW + 1, 1);
    var first = letter_(index + 1) + FIRST_ROW;
    var all = "$" + letter_(index + 1) + "$" + FIRST_ROW + ":$" + letter_(index + 1);
    if (header === "Name") body.setDataValidation(rule_("formula", "=COUNTIF(" + all + "," + first + ")=1", "This name is already on the list."));
    if (header === "Email") body.setDataValidation(rule_("formula", "=AND(REGEXMATCH(" + first + ',"^[^@ ]+@ucdavis\\.edu$"),COUNTIF(' + all + "," + first + ")=1)", "Type their @ucdavis.edu email, the same one as on AggieLife. Each email can be on the list once."));
    if (header === "Discord user ID") body.setDataValidation(discordIdRule_(first));
    if (header === "Current role") body.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(ROLES, true).setAllowInvalid(false)
      .setHelpText("Pick a current officer role, or leave it empty. A new role needs an officer vote first, then add it to ROLES in the script.").build());
    if (dates.indexOf(header) >= 0) body.setDataValidation(rule_("requireDate", null, "Type a date like 2027-01-07."));
  });
  var quarters = headers.map(function (header, index) { return QUARTER.test(header) ? sheet.getRange(FIRST_ROW, index + 1, LAST_ROW - FIRST_ROW + 1, 1) : null; }).filter(Boolean);
  sheet.setConditionalFormatRules([
    startsWith_("Active", "#c8e6c9", quarters),
    startsWith_("Member", "#c8e6c9", [status]),
    startsWith_("Pending", "#ffe0b2", [status]),
    startsWith_("NOT VERIFIED", "#ef9a9a", [sheet.getRange(FIRST_ROW, headers.indexOf("Email verified by") + 1, LAST_ROW - FIRST_ROW + 1, 1)]),
    startsWith_("OVERDUE", "#ef9a9a", [sheet.getRange(FIRST_ROW, 3, LAST_ROW - FIRST_ROW + 1, 1)]),
    startsWith_("Approved", "#ffe0b2", [sheet.getRange(FIRST_ROW, 3, LAST_ROW - FIRST_ROW + 1, 1)]),
  ]);

  var locked = [sheet.getRange(HEADER_ROW, 1, 2, headers.length)];
  headers.forEach(function (header, index) {
    if (settings[index][0] !== YOU) locked.push(sheet.getRange(FIRST_ROW, index + 1, LAST_ROW - FIRST_ROW + 1, 1));
  });
  lock_(sheet, locked);
}

/** One plain check with its own error message. */
function rule_(kind, formula, message) {
  var rule = SpreadsheetApp.newDataValidation().setAllowInvalid(false).setHelpText(message);
  return (kind === "requireDate" ? rule.requireDate() : rule.requireFormulaSatisfied(formula)).build();
}

function discordIdRule_(cell) {
  return rule_("formula", '=REGEXMATCH(TO_TEXT(' + cell + '),"^[0-9]{17,20}$")',
    "Paste their Discord user ID: a long number, not their username. On Discord, right-click their name and pick Copy User ID.");
}

/** Google asks "are you sure?" before anyone types in these cells. */
function lock_(sheet, ranges) {
  sheet.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function (protection) { protection.remove(); });
  ranges.forEach(function (range) { range.protect().setDescription("Fills itself in. Don't type here.").setWarningOnly(true); });
}

/** Run this if someone breaks a sheet. It puts back every color, check, lock and formula, and keeps the data. */
function repairSheets() {
  styleApplications_();
  var file = memberFile_();
  var members = file.getSheetByName(MEMBERS);
  styleMembers_(members);
  writeMemberFormulas_(members);
  writeEmailChecks_(members);
  file.getSheets().forEach(function (sheet) {
    if (!QUARTER.test(sheet.getName())) return;
    writeAttendanceFormulas_(sheet);
    styleAttendance_(sheet);
  });
  repairLogs();
}

function styleApplications_() {
  var sheet = applicationSheet_();
  var columns = columns_(sheet, 1);
  var body = sheet.getMaxRows() - 1;
  sheet.getRange(2, columns["Reached out?"], body, 1).setDataValidation(list_(["YES", "NO"]));
  sheet.getRange(2, columns["Intro call done?"], body, 1).setDataValidation(list_(["Yes", "No"]));
  sheet.getRange(2, columns["Status"], body, 1).setDataValidation(list_(["New", "Waiting for reply", "No reply", "Call booked", "Accepted", "Not interested", "Rejected"]));
  var look = {
    "Timestamp": [FORM, 150], "Email Address": [FORM, 210], "Name": [FORM, 150],
    "Reached out?": [YOU, 140], "Last messaged on": [YOU, 165], "Status": [YOU, 140], "Intro call done?": [YOU, 160],
    "Notes": [YOU, 330], "Graduation year": [FORM, 150], "Major": [FORM, 240],
    "Why CGD?": [FORM, 300], "Political Lean": [FORM, 240], "Time Commitments": [FORM, 280],
    "How'd you hear about us?": [FORM, 190], "Anything Else?": [FORM, 240], "Which officer told you?": [FORM, 180],
    "Email Consent": [FORM, 120], "UC Davis Verification": [FORM, 160],
  };
  sheet.getRange(1, 1, sheet.getMaxRows(), sheet.getLastColumn()).setFontFamily("Arial").setFontSize(10)
    .setHorizontalAlignment("left").setVerticalAlignment("middle").setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
  Object.keys(look).forEach(function (name) {
    if (!columns[name]) return;
    sheet.setColumnWidth(columns[name], look[name][1]);
    sheet.getRange(1, columns[name]).setBackground(look[name][0].background).setFontColor("#ffffff").setFontWeight("bold")
      .setNote(look[name][0] === FORM ? "Purple: auto-fills from the application form. Don't type here." : look[name][0].label + ".");
  });
  sheet.getRange(1, columns["Status"]).setNote("Green: you type. This sheet is only for people we haven't accepted yet. Once you pick Accepted, they are copied to the Member List, and everything after that is tracked there.");
  sheet.getRange(2, columns["Timestamp"], body, 1).setNumberFormat("yyyy-mm-dd h:mm am/pm");
  sheet.getRange(2, columns["Last messaged on"], body, 1).setNumberFormat("yyyy-mm-dd");
  sheet.hideColumns(columns["Email Consent"]);
  sheet.hideColumns(columns["UC Davis Verification"]);
  sheet.setFrozenRows(1);
  sheet.setFrozenColumns(3);
  var reached = [sheet.getRange(2, columns["Reached out?"], body, 1)];
  var status = [sheet.getRange(2, columns["Status"], body, 1)];
  var statusCell = "$" + letter_(columns["Status"]) + "2";
  sheet.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied('=REGEXMATCH(' + statusCell + ',"^(Accepted|Not interested|Rejected)$")')
      .setFontColor("#9e9e9e").setBackground("#f3f3f3")
      .setRanges([sheet.getRange(2, 1, body, sheet.getLastColumn())]).build(),
    startsWith_("NO", "#ef9a9a", reached), startsWith_("YES", "#c8e6c9", reached),
    startsWith_("Accepted", "#c8e6c9", status),
    startsWith_("New", "#ef9a9a", status), startsWith_("Waiting", "#ffe0b2", status), startsWith_("Call", "#ffe0b2", status),
  ]);
  sheet.getRange(2, columns["Last messaged on"], body, 1).setDataValidation(rule_("requireDate", null, "Type a date like 2027-01-07."));
  var locked = [sheet.getRange(1, 1, 1, sheet.getLastColumn())];
  Object.keys(look).forEach(function (name) {
    if (columns[name] && look[name][0] === FORM) locked.push(sheet.getRange(2, columns[name], body, 1));
  });
  lock_(sheet, locked);
}


function list_(choices) {
  return SpreadsheetApp.newDataValidation().requireValueInList(choices, true).setAllowInvalid(false).build();
}

function startsWith_(text, color, ranges) {
  return SpreadsheetApp.newConditionalFormatRule().whenTextStartsWith(text).setBackground(color).setRanges(ranges).build();
}

/* ---------- Warning log, spending log and interview notes ---------- */

/** column: [who fills it, width, where it comes from, check ("date", "id", "officer", "money" or a list), formula: {column}, # = this row, @ = the row above] */
var LOGS = {
  WARNING_LOG_ID: {
    tab: "Warnings",
    title: "One row per step. Log it the same day. Rules: constitution, Article IX.",
    columns: {
      "Date": [YOU, 110, "Day it happened", "date"],
      "Name": [YOU, 150, "Same as the Member List"],
      "Step taken": [YOU, 180, "Pick one", ["1. Warning", "2. Lost a turn or Q&A", "3. Asked to leave", "4. Removal proposed", "Suspension"]],
      "What to do next": [AUTO, 470, "Works itself out", null,
        '=IF({Name}#="","",IFS({Step taken}#="","Pick the step taken",{Decision}#<>"","Closed: "&LOWER({Decision}#),' +
        'AND({Step taken}#="Suspension",{Date}#<>"",TODAY()>{Date}#+14),"The suspension ended: no decision within 14 days",' +
        'AND(OR({Step taken}#="Suspension",{Step taken}#="4. Removal proposed"),{Reason sent to them on}#=""),IF({Step taken}#="Suspension","Tell the other officers within 24 hours. ","")&"Send them the reason in writing",' +
        'AND(OR({Step taken}#="Suspension",{Step taken}#="4. Removal proposed"),TODAY()<={Reason sent to them on}#+3),"They can reply until "&TEXT({Reason sent to them on}#+3,"yyyy-mm-dd")&IF({Step taken}#="Suspension",". Decide by "&TEXT({Date}#+14,"yyyy-mm-dd"),""),' +
        'OR({Step taken}#="Suspension",{Step taken}#="4. Removal proposed"),"Decide now: two-thirds of officers, or both Co-Presidents"&IF({Step taken}#="Suspension",". Last day "&TEXT({Date}#+14,"yyyy-mm-dd"),""),' +
        'COUNTIFS({Name}$3:{Name}@,{Name}#,{Step taken}$3:{Step taken}@,"3. Asked to leave")>0,"Kept going after step 3. Any officer may recommend removal",TRUE,"Nothing more to do"))'],
      "What happened": [YOU, 330, "Facts only: what was said or done"],
      "Where": [YOU, 170, "Meeting or channel"],
      "Officer": [YOU, 150, "Who took the step", "officer"],
      "Reason sent to them on": [YOU, 180, "Only for removal or suspension", "date"],
      "Decision": [YOU, 150, "Only for removal or suspension", ["Removed", "Not removed", "Suspension ended early"]],
      "How it was decided": [YOU, 230, "Vote count, or both Co-Presidents"],
      "Earlier steps": [AUTO, 120, "Counts older rows with this name", null, '=IF({Name}#="","",COUNTIF({Name}$3:{Name}@,{Name}#))'],
      "Discord user ID": [YOU, 180, "Copy it from the Member List", "id"],
    },
    colors: { "What to do next": [["Closed", "#e0e0e0"], ["Nothing", "#c8e6c9"], ["They can", "#ffe0b2"], ["Decide", "#ef9a9a"], ["Tell", "#ef9a9a"], ["Send", "#ef9a9a"], ["Kept", "#ef9a9a"]] },
  },
  SPENDING_LOG_ID: {
    tab: "Spending",
    title: '="Money we have now: "&TEXT(SUMIFS({Amount}$4:{Amount}$200,{Type}$4:{Type}$200,"Money in")-SUMIFS({Amount}$4:{Amount}$200,{Type}$4:{Type}$200,"Expense",{Check}$4:{Check}$200,"Approved*")-SUMIFS({Amount}$4:{Amount}$200,{Type}$4:{Type}$200,"Expense",{Check}$4:{Check}$200,"Complete*"),"$#,##0.00")',
    columns: {
      "Date": [YOU, 120, "Day of the request", "date"],
      "Type": [YOU, 105, "Pick one", ["Expense", "Money in"]],
      "Amount": [YOU, 100, "Always a plain number", "money"],
      "What it was for": [YOU, 240, "Item, or where the money came from"],
      "Check": [AUTO, 430, "Checks the constitution's money rules", null,
        '=IF({Amount}#="","",IF({Type}#="Money in",IF({What it was for}#="","Say where the money came from","Complete"),LET(' +
        'spendRole,IFNA(XLOOKUP({Requested by}#,Officers!$A:$A,Officers!$B:$B),""),okRole,IFNA(XLOOKUP({Approved by}#,Officers!$A:$A,Officers!$B:$B),""),extraRole,IFNA(XLOOKUP({Second approval}#,Officers!$A:$A,Officers!$B:$B),""),' +
        'done,IF({Receipt link}#="","Approved. Add the receipt","Complete"),IFS({Type}#="","Pick a type",{Requested by}#="","Say who is spending",{Approved by}#="","Not approved yet. Don\'t buy it",{Approved by}#={Requested by}#,"You can\'t approve your own spending",' +
        'AND(spendRole="Financial Officer",{Amount}#>50,okRole<>"Co-President"),"Over $50 and the Financial Officer is spending: a Co-President has to approve",spendRole="Financial Officer",done,' +
        'okRole<>"Financial Officer","The Financial Officer has to approve this",{Amount}#<=50,done,{Second approval}#="","Over $50: a Co-President has to approve too",{Second approval}#={Requested by}#,"The second approval can\'t come from the person spending",' +
        'extraRole<>"Co-President","The second approval has to be a Co-President",TRUE,done))))'],
      "Requested by": [YOU, 150, "Who is spending", "officer?"],
      "Approved by": [YOU, 150, "Financial Officer", "officer"],
      "Second approval": [YOU, 170, "Co-President, if over $50", "officer"],
      "Receipt link": [YOU, 200, "Link to the photo or PDF"],
      "Balance": [AUTO, 120, "After this row", null,
        '=IF({Amount}#="","",SUMIFS({Amount}$4:{Amount}#,{Type}$4:{Type}#,"Money in")-SUMIFS({Amount}$4:{Amount}#,{Type}$4:{Type}#,"Expense",{Check}$4:{Check}#,"Approved*")-SUMIFS({Amount}$4:{Amount}#,{Type}$4:{Type}#,"Expense",{Check}$4:{Check}#,"Complete*"))'],
    },
    colors: { "Check": [["Complete", "#c8e6c9"], ["Approved", "#ffe0b2"], ["Not", "#ef9a9a"], ["Over", "#ef9a9a"], ["The", "#ef9a9a"], ["You", "#ef9a9a"], ["Say", "#ffe0b2"], ["Pick", "#ffe0b2"]] },
  },
  INTERVIEW_NOTES_ID: {
    tab: "Interviews",
    title: "What people said on the intro call. People are added when you pick Call booked or tick Intro call done in the applications sheet. Accept or reject them there, not here.",
    columns: {
      "Name": [FORM, 170, "Application"],
      "Email": [FORM, 220, "Application"],
      "Applied on": [FORM, 120, "Application", "date"],
      "Call on": [YOU, 120, "Day of the call", "date"],
      "Officers on the call": [YOU, 180, "Names"],
      "What they want from the club": [YOU, 300, "Question 1"],
      "Topic they steelmanned": [YOU, 220, "Question 2"],
      "How it went": [YOU, 320, "Did they make a fair case for the other side?"],
      "Agrees to the rules?": [YOU, 170, "Steelman first, ideas not people", ["Yes", "No"]],
      "When they're free": [YOU, 220, "Question 4"],
      "Wants to": [YOU, 140, "Question 4", ["Speak", "Moderate", "Take notes", "Anything"]],
      "Political lean": [FORM, 260, "Application. Keep private"],
      "Signs of bad faith": [YOU, 260, "Leave empty if none. Never their politics"],
      "Decide by": [AUTO, 300, "3 days after the call", null, '=IF(OR({Name}#="",{Call on}#=""),"",TEXT({Call on}#+3,"yyyy-mm-dd")&IF({Signs of bad faith}#="",""," (rejecting needs a second officer)"))'],
    },
    colors: {},
  },
};

function logFile_(property) {
  var id = PropertiesService.getScriptProperties().getProperty(property);
  return id ? SpreadsheetApp.openById(id) : null;
}

/** Puts back the layout, checks, locks and formulas of all three logs. Keeps the data. */
function repairLogs() {
  Object.keys(LOGS).forEach(function (property) {
    var file = logFile_(property);
    if (!file) return;
    writeOfficers_(file);
    styleLog_(file, LOGS[property]);
  });
}

/** A copy of the current officers from the Members tab, used by the dropdowns and the money check. */
function writeOfficers_(file) {
  var members = memberFile_().getSheetByName(MEMBERS);
  var columns = columns_(members, HEADER_ROW);
  var officers = members.getRange(FIRST_ROW, 1, LAST_ROW - FIRST_ROW + 1, members.getLastColumn()).getValues()
    .filter(function (row) { return row[0] && row[columns["Current role"] - 1]; })
    .map(function (row) { return [row[0], row[columns["Current role"] - 1]]; });
  var sheet = file.getSheetByName("Officers") || file.insertSheet("Officers", file.getSheets().length);
  sheet.clear();
  sheet.getRange(1, 1, 1, 2).setValues([["Name", "Role"]]).setFontWeight("bold").setFontColor("#ffffff").setBackground(AUTO.background)
    .setNote("Grey: copied from Current role on the Member List. Change it there.");
  if (officers.length) sheet.getRange(2, 1, officers.length, 2).setValues(officers);
  sheet.setColumnWidth(1, 200).setColumnWidth(2, 200);
  lock_(sheet, [sheet.getRange("A:B")]);
}

function styleLog_(file, log) {
  var sheet = file.getSheetByName(log.tab);
  var names = Object.keys(log.columns);
  var rows = LAST_ROW - 3;
  sheet.getRange(1, 1, sheet.getMaxRows(), sheet.getMaxColumns()).clearDataValidations();
  sheet.getRange(2, 1, 1, names.length).setValues([names]);
  styleSheet_(sheet, 2, names.length, names.map(function (name) { return log.columns[name][1]; }));
  sheet.getRange(1, 1, 1, sheet.getMaxColumns()).clearContent().setBackground(null).setFontColor("#1c2333").setFontWeight("bold")
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.OVERFLOW);
  var withLetters = function (formula) {
    return names.reduce(function (text, name, index) { return text.split("{" + name + "}").join("$" + letter_(index + 1)); }, formula);
  };
  if (log.title.charAt(0) === "=") sheet.getRange("A1").setFormula(withLetters(log.title));
  else sheet.getRange("A1").setValue(log.title);
  sheet.getRange(2, 1, 1, names.length).setBackgrounds([names.map(function (name) { return log.columns[name][0].background; })])
    .setNotes([names.map(function (name) { return log.columns[name][0].label + ". " + log.columns[name][2] + "."; })]);
  sheet.getRange(3, 1, 1, names.length).setValues([names.map(function (name) { return log.columns[name][2]; })])
    .setFontStyle("italic").setFontColor("#555555").setBackground("#eeeeee").setFontSize(9);
  sheet.setFrozenRows(3);

  var locked = [sheet.getRange(2, 1, 2, names.length)];
  var rules = [];
  names.forEach(function (name, index) {
    var column = log.columns[name];
    var body = sheet.getRange(4, index + 1, rows, 1).setHorizontalAlignment("left");
    var check = column[3];
    var officers = file.getSheetByName("Officers").getRange("A2:A30");
    if (check === "date") body.setNumberFormat("yyyy-mm-dd").setDataValidation(rule_("requireDate", null, "Type a date like 2027-01-07."));
    if (check === "id") body.setNumberFormat("@").setDataValidation(discordIdRule_(letter_(index + 1) + "4"));
    if (check === "money") body.setNumberFormat("$#,##0.00").setDataValidation(rule_("formula", "=AND(ISNUMBER(" + letter_(index + 1) + "4)," + letter_(index + 1) + "4>0)", "Type a number above 0, like 34.50. Use Type to say if it came in or went out."));
    if (check === "officer" || check === "officer?") {
      body.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(officers, true).setAllowInvalid(check === "officer?")
        .setHelpText("Pick a current officer. If someone is missing, set their Current role on the Member List.").build());
    }
    if (Array.isArray(check)) body.setDataValidation(list_(check));
    if (column[4]) {
      var formulas = [];
      for (var row = 4; row <= LAST_ROW; row++) formulas.push([withLetters(column[4]).replace(/#/g, row).replace(/@/g, row - 1)]);
      body.setFormulas(formulas).setBackground("#f3f3f3");
      locked.push(body);
    }
    if (name === "Balance") body.setNumberFormat("$#,##0.00");
    (log.colors[name] || []).forEach(function (color) { rules.push(startsWith_(color[0], color[1], [body])); });
  });
  sheet.setConditionalFormatRules(rules);
  lock_(sheet, locked);
}

/** Someone has an intro call: give them a row in the interview notes. */
function addInterview_(person) {
  var file = logFile_("INTERVIEW_NOTES_ID");
  if (!file) return;
  var sheet = file.getSheetByName(LOGS.INTERVIEW_NOTES_ID.tab);
  var rows = sheet.getRange(4, 1, LAST_ROW - 3, 2).getValues();
  for (var i = 0; i < rows.length; i++) {
    if (emailKey_(rows[i][1]) === emailKey_(person["Email Address"])) return;
    if (rows[i][0]) continue;
    sheet.getRange(4 + i, 1, 1, 3).setValues([[person["Name"], person["Email Address"], text_(person["Timestamp"])]]);
    sheet.getRange(4 + i, Object.keys(LOGS.INTERVIEW_NOTES_ID.columns).indexOf("Political lean") + 1).setValue(person["Political Lean"]);
    return;
  }
}

/* ---------- Interest form ---------- */

var GRADUATION_QUESTION = "Graduation year";

/** Runs every day. The form always offers the next 6 graduation years, plus "Other" to type one. */
function updateGraduationYears() {
  var today = new Date();
  var first = today.getMonth() >= 6 ? today.getFullYear() + 1 : today.getFullYear();
  var years = [];
  for (var i = 0; i < 6; i++) years.push(String(first + i));
  FormApp.getActiveForm().getItems(FormApp.ItemType.MULTIPLE_CHOICE).forEach(function (item) {
    if (item.getTitle() !== GRADUATION_QUESTION) return;
    var question = item.asMultipleChoiceItem();
    var current = question.getChoices().map(function (choice) { return choice.getValue(); });
    if (current.join() !== years.join()) question.setChoiceValues(years);
    if (!question.hasOtherOption()) question.showOtherOption(true);
  });
}

/* ---------- Shared helpers ---------- */

function styleSheet_(sheet, headerRow, width, widths) {
  if (sheet.getMaxRows() < LAST_ROW) sheet.insertRowsAfter(sheet.getMaxRows(), LAST_ROW - sheet.getMaxRows());
  sheet.getRange(1, 1, LAST_ROW, width).setFontFamily("Arial").setFontSize(10).setVerticalAlignment("middle")
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
  sheet.getRange(headerRow, 1, 1, width).setFontWeight("bold").setFontColor("#ffffff").setHorizontalAlignment("left");
  sheet.setFrozenRows(headerRow);
  sheet.setFrozenColumns(1);
  sheet.setRowHeights(1, headerRow, 30);
  widths.forEach(function (pixels, index) { sheet.setColumnWidth(index + 1, pixels); });
}

function columns_(sheet, headerRow) {
  var found = {};
  sheet.getRange(headerRow, 1, 1, sheet.getLastColumn()).getValues()[0].forEach(function (name, index) {
    name = String(name).trim();
    if (name && !found[name]) found[name] = index + 1;
  });
  return found;
}

function record_(sheet, row, columns) {
  var values = sheet.getRange(row, 1, 1, sheet.getLastColumn()).getValues()[0];
  var record = {};
  Object.keys(columns).forEach(function (name) { record[name] = values[columns[name] - 1]; });
  return record;
}

function text_(value) {
  return value instanceof Date ? day_(value) : value == null ? "" : value;
}

function day_(date) {
  return Utilities.formatDate(date, "America/Los_Angeles", "yyyy-MM-dd");
}

function addDays_(date, days) {
  return new Date(date.getTime() + days * 86400000);
}

function emailKey_(email) {
  return String(email || "").trim().toLowerCase();
}

function letter_(column) {
  var letters = "";
  while (column > 0) {
    letters = String.fromCharCode(65 + ((column - 1) % 26)) + letters;
    column = Math.floor((column - 1) / 26);
  }
  return letters;
}

/** Run once after pasting this file. Safe to run again. */
function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (trigger) { ScriptApp.deleteTrigger(trigger); });
  var form = FormApp.getActiveForm();
  ScriptApp.newTrigger("onFormSubmit").forForm(form).onFormSubmit().create();
  ScriptApp.newTrigger("catchUp").timeBased().everyMinutes(10).create();
  ScriptApp.newTrigger("updateGraduationYears").timeBased().everyDays(1).atHour(4).create();
  ScriptApp.newTrigger("onApplicationsEdit").forSpreadsheet(form.getDestinationId()).onEdit().create();
  ScriptApp.newTrigger("onMembersEdit").forSpreadsheet(memberFile_().getId()).onEdit().create();
}
