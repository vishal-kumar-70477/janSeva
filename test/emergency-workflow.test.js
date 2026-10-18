const assert = require("node:assert/strict");
const test = require("node:test");

const emergencyModel = require("../src/models/emergency.model");
const doctorEmergencyModel = require("../src/models/doctorEmergency.model");
const assignModel = require("../src/models/assign.model");
const patientModel = require("../src/models/patient.model");
const hospitalEmergencyController = require("../src/controllers/hospitalEmergency.controller");
const doctorFeatureController = require("../src/controllers/doctorFeature.controller");

function query(value){
    return {
        select(){return this;},
        sort(){return this;},
        lean(){return Promise.resolve(value);},
        then(resolve,reject){return Promise.resolve(value).then(resolve,reject);}
    };
}

function applyUpdate(record,update){
    const updated = {...record};
    Object.assign(updated,update.$set || {});
    Object.keys(update.$unset || {}).forEach(key => delete updated[key]);
    Object.entries(update.$push || {}).forEach(([key,value]) => {
        updated[key] = [...(updated[key] || []),value];
    });
    return updated;
}

function response(){
    return {
        statusCode:200,
        body:null,
        status(code){this.statusCode = code;return this;},
        json(body){this.body = body;return this;}
    };
}

function emergency(status,extra = {}){
    return {
        _id:"emergency-record",
        caseId:"JAN-EMG-TEST",
        patientId:"PT-TEST",
        selectedHospitalId:"hospital-test",
        selectedHospitalName:"JanSeva Hospital",
        requiredDepartment:"Emergency Medicine",
        requiredSpecialization:"Emergency Physician",
        whatHappened:"Emergency",
        currentSymptoms:"Injury",
        whenDidItStart:"Today",
        currentCondition:"Stable",
        severity:"Serious",
        status,
        statusHistory:[],
        ...extra
    };
}

function assignment(status,doctorId = "doctor-test"){
    return {
        _id:"assignment-record",
        caseId:"JAN-EMG-TEST",
        doctorId,
        doctorDetails:{
            fullName:"Dr. Test",
            department:"Emergency Medicine",
            specialization:"Emergency Physician"
        },
        assignmentDate:"2026-10-15",
        status,
        statusHistory:[]
    };
}

const patient = {
    patientId:"PT-TEST",
    fullName:"Test Patient",
    dateOfBirth:new Date("1990-01-01"),
    gender:"Other"
};

test("hospital can move a confirmed, arriving case Under Care and records receipt", async t => {
    let current = emergency("Patient Arriving",{patientArrivedAt:new Date("2026-10-15T12:00:00Z")});
    const doctorAssignment = assignment("Accepted");

    t.mock.method(emergencyModel,"findOne",() => query(current));
    t.mock.method(emergencyModel,"findOneAndUpdate",(_filter,update) => {
        current = applyUpdate(current,update);
        return query(current);
    });
    t.mock.method(doctorEmergencyModel,"findOne",() => query(doctorAssignment));
    t.mock.method(assignModel,"findOne",() => query(null));
    t.mock.method(patientModel,"findOne",() => query(patient));

    const res = response();
    await hospitalEmergencyController.updateCaseStatus({
        hospitalId:"hospital-test",
        params:{caseId:current.caseId},
        body:{status:"Under Care"}
    },res);

    assert.equal(res.statusCode,200);
    assert.equal(res.body.case.status,"Under Care");
    assert.ok(current.patientReceivedAt instanceof Date);
    assert.equal(String(current.patientReceivedBy),"hospital-test");
    assert.equal(current.statusHistory.at(-1).actorRole,"hospital");
});

test("Under Care is rejected until the hospital records patient arrival", async t => {
    const current = emergency("Patient Arriving");
    t.mock.method(emergencyModel,"findOne",() => query(current));
    t.mock.method(emergencyModel,"findOneAndUpdate",() => {
        assert.fail("Under Care must not be saved before arrival is recorded");
    });
    t.mock.method(doctorEmergencyModel,"findOne",() => query(assignment("Accepted")));
    t.mock.method(assignModel,"findOne",() => query(null));

    const res = response();
    await hospitalEmergencyController.updateCaseStatus({
        hospitalId:"hospital-test",
        params:{caseId:current.caseId},
        body:{status:"Under Care"}
    },res);

    assert.equal(res.statusCode,409);
    assert.match(res.body.message,/patient has arrived/i);
});

test("hospital confirms actual arrival only for a confirmed Patient Arriving case", async t => {
    let current = emergency("Patient Arriving");
    const doctorAssignment = assignment("Accepted");
    t.mock.method(emergencyModel,"findOne",() => query(current));
    t.mock.method(emergencyModel,"findOneAndUpdate",(_filter,update) => {
        current = applyUpdate(current,update);
        return query(current);
    });
    t.mock.method(doctorEmergencyModel,"findOne",() => query(doctorAssignment));
    t.mock.method(assignModel,"findOne",() => query(null));
    t.mock.method(patientModel,"findOne",() => query(patient));

    const res = response();
    await hospitalEmergencyController.markPatientArrived({
        hospitalId:"hospital-test",
        params:{caseId:current.caseId}
    },res);

    assert.equal(res.statusCode,200);
    assert.ok(current.patientArrivedAt instanceof Date);
    assert.equal(current.arrivalHistory.at(-1).actorRole,"hospital");
    assert.ok(res.body.case.patientArrivedAt instanceof Date);
});

test("hospital cannot skip required stages or update a case without doctor confirmation", async t => {
    const current = emergency("Incoming");
    t.mock.method(emergencyModel,"findOne",() => query(current));
    t.mock.method(emergencyModel,"findOneAndUpdate",() => {
        assert.fail("Invalid transition must not be saved");
    });

    const skipped = response();
    await hospitalEmergencyController.updateCaseStatus({
        hospitalId:"hospital-test",
        params:{caseId:current.caseId},
        body:{status:"Patient Arriving"}
    },skipped);
    assert.equal(skipped.statusCode,409);

    current.status = "Patient Arriving";
    t.mock.method(doctorEmergencyModel,"findOne",() => query(null));
    t.mock.method(assignModel,"findOne",() => query(null));
    const unconfirmed = response();
    await hospitalEmergencyController.updateCaseStatus({
        hospitalId:"hospital-test",
        params:{caseId:current.caseId},
        body:{status:"Under Care"}
    },unconfirmed);
    assert.equal(unconfirmed.statusCode,409);
});

test("hospital cannot complete a case or archive a case before completion", async t => {
    t.mock.method(emergencyModel,"findOne",() => query(emergency("Under Care")));
    const res = response();
    await hospitalEmergencyController.updateCaseStatus({
        hospitalId:"hospital-test",
        params:{caseId:"JAN-EMG-TEST"},
        body:{status:"Completed"}
    },res);
    assert.equal(res.statusCode,403);

    t.mock.method(emergencyModel,"findOne",() => query(emergency("Under Care")));
    const archive = response();
    await hospitalEmergencyController.archiveCase({
        hospitalId:"hospital-test",
        params:{caseId:"JAN-EMG-TEST"}
    },archive);
    assert.equal(archive.statusCode,409);
});

test("only the assigned doctor can confirm, and confirmation cannot be repeated", async t => {
    let doctorAssignment = assignment("Doctor Assigned");
    const current = emergency("Doctor Assigned");
    let writes = 0;

    t.mock.method(doctorEmergencyModel,"findOne",() => query(doctorAssignment));
    t.mock.method(emergencyModel,"findOne",() => query(current));
    t.mock.method(doctorEmergencyModel,"findOneAndUpdate",(_filter,update) => {
        writes += 1;
        doctorAssignment = applyUpdate(doctorAssignment,update);
        return query(doctorAssignment);
    });
    t.mock.method(assignModel,"updateOne",async () => ({modifiedCount:1}));

    const first = response();
    await doctorFeatureController.confirmEmergencyAssignment({
        user:{id:"doctor-test",role:"doctor"},
        params:{caseId:current.caseId}
    },first);
    assert.equal(first.statusCode,200);
    assert.ok(doctorAssignment.acceptedAt instanceof Date);
    assert.equal(doctorAssignment.statusHistory.at(-1).actorRole,"doctor");

    const duplicate = response();
    await doctorFeatureController.confirmEmergencyAssignment({
        user:{id:"doctor-test",role:"doctor"},
        params:{caseId:current.caseId}
    },duplicate);
    assert.equal(duplicate.statusCode,409);
    assert.equal(writes,1);
});

test("an unassigned doctor cannot confirm or complete another doctor's case", async t => {
    t.mock.method(doctorEmergencyModel,"findOne",() => query(null));
    t.mock.method(assignModel,"findOne",() => query(null));

    const confirm = response();
    await doctorFeatureController.confirmEmergencyAssignment({
        user:{id:"other-doctor",role:"doctor"},
        params:{caseId:"JAN-EMG-TEST"}
    },confirm);
    assert.equal(confirm.statusCode,403);

    const complete = response();
    await doctorFeatureController.completeEmergencyCase({
        user:{id:"other-doctor",role:"doctor"},
        params:{caseId:"JAN-EMG-TEST"}
    },complete);
    assert.equal(complete.statusCode,403);
});

test("assigned doctor completes only an Under Care case and records the completion", async t => {
    const doctorAssignment = assignment("Accepted");
    let current = emergency("Under Care");

    t.mock.method(doctorEmergencyModel,"findOne",() => query(doctorAssignment));
    t.mock.method(emergencyModel,"findOne",() => query(current));
    t.mock.method(doctorEmergencyModel,"findOneAndUpdate",(_filter,update) =>
        query(applyUpdate(doctorAssignment,update)));
    t.mock.method(emergencyModel,"findOneAndUpdate",(_filter,update) => {
        current = applyUpdate(current,update);
        return query(current);
    });
    t.mock.method(assignModel,"updateOne",async () => ({modifiedCount:1}));

    const res = response();
    await doctorFeatureController.completeEmergencyCase({
        user:{id:"doctor-test",role:"doctor"},
        params:{caseId:current.caseId}
    },res);

    assert.equal(res.statusCode,200);
    assert.equal(current.status,"Completed");
    assert.equal(current.statusHistory.at(-1).actorRole,"doctor");
});

test("completed cases are archived without changing completion status", async t => {
    let current = emergency("Completed");
    let assignmentRecord = assignment("Completed");

    t.mock.method(emergencyModel,"findOne",() => query(current));
    t.mock.method(emergencyModel,"findOneAndUpdate",(_filter,update) => {
        current = applyUpdate(current,update);
        return query(current);
    });
    t.mock.method(patientModel,"findOne",() => query(patient));
    t.mock.method(doctorEmergencyModel,"findOne",() => query(assignmentRecord));
    t.mock.method(assignModel,"findOne",() => query(null));

    const res = response();
    await hospitalEmergencyController.archiveCase({
        hospitalId:"hospital-test",
        params:{caseId:current.caseId}
    },res);

    assert.equal(res.statusCode,200);
    assert.equal(current.status,"Completed");
    assert.equal(current.isArchived,true);
    assert.ok(current.archivedAt instanceof Date);
    assert.equal(current.archiveHistory.at(-1).actorRole,"hospital");
    assert.equal(res.body.case.isArchived,true);

    assignmentRecord = null;
    const duplicate = response();
    await hospitalEmergencyController.archiveCase({
        hospitalId:"hospital-test",
        params:{caseId:current.caseId}
    },duplicate);
    assert.equal(duplicate.statusCode,409);
});

test("active and archived hospital case lists are filtered separately", async t => {
    const activeCase = emergency("Under Care");
    const archivedCase = emergency("Completed",{isArchived:true});
    let capturedFilters = [];

    t.mock.method(emergencyModel,"find",filter => {
        capturedFilters.push(filter);
        return query(filter.isArchived === true ? [archivedCase] : [activeCase]);
    });
    t.mock.method(patientModel,"find",() => query([patient]));
    t.mock.method(doctorEmergencyModel,"find",() => query([]));
    t.mock.method(assignModel,"find",() => query([]));

    const active = response();
    await hospitalEmergencyController.getCases({hospitalId:"hospital-test",query:{}},active);
    assert.deepEqual(active.body.cases.map(item => item.status),["Under Care"]);
    assert.deepEqual(capturedFilters[0].$or,[{isArchived:false},{isArchived:{$exists:false}}]);

    const archived = response();
    await hospitalEmergencyController.getCases({
        hospitalId:"hospital-test",
        query:{archived:"true"}
    },archived);
    assert.deepEqual(archived.body.cases.map(item => item.status),["Completed"]);
    assert.equal(capturedFilters[1].isArchived,true);
});
