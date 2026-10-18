(() => {
  'use strict';

  const patientBase = '/janseva/patient-feature';
  const hospitalBase = '/janseva/hospital/emergency';
  const CASE_STATUS_FLOW = [
  'Incoming',
  'Hospital Accepted',
  'Doctor Assigned',
  'Preparing',
  'Patient Arriving',
  'Under Care',
  'Completed',
];
  async function request(url, options = {}) {
    const response = await fetch(url, {
      credentials: 'same-origin',
      ...options,
      headers: {
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...options.headers,
      },
    });
    let result;
    try {
      result = await response.json();
    } catch (error) {
      throw new Error('The server returned an unreadable response.');
    }
    if (!response.ok || result.success === false) {
      throw new Error(result.message || 'The emergency request could not be completed.');
    }
    return result;
  }

  function jsonOptions(method, body) {
    return { method, body: JSON.stringify(body) };
  }

  window.EmergencyAPI = {
    CASE_STATUS_FLOW,

    async findEmergencyHospitals(payload) {
      return request(`${patientBase}/findEmergencyHospitals`, jsonOptions('POST', payload));
    },

    async findEmergencyHospitalsAnyDistrict(payload) {
      return request(`${patientBase}/findEmergencyHospitalsAnyDistrict`, jsonOptions('POST', payload));
    },

    async createEmergency(payload) {
      const form = new FormData();
      [
        'whatHappened',
        'currentSymptoms',
        'otherSymptom',
        'whenDidItStart',
        'currentCondition',
        'selectedHospitalId',
      ].forEach(key => form.append(key, payload[key] || ''));
      if (payload.reportFile) form.append('reportPdf', payload.reportFile);
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 30000);
      try {
        const result = await request(`${patientBase}/createEmergency`, {
          method: 'POST',
          body: form,
          signal: controller.signal,
        });
        return result.emergency;
      } catch (error) {
        if (controller.signal.aborted) {
          throw new Error('The request timed out. Refresh your emergency status before trying again.');
        }
        throw error;
      } finally {
        window.clearTimeout(timeout);
      }
    },

    async getCase(caseId) {
      const result = await request(`${patientBase}/emergency/active`);
      return result.emergency?.caseId === caseId ? result.emergency : null;
    },

    async getCaseStatus() {
      const result = await request(`${patientBase}/emergency/active`);
      return result.emergency
        ? { status: result.emergency.status, statusHistory: result.emergency.statusHistory }
        : null;
    },

    async getActiveCaseForPatient() {
      const result = await request(`${patientBase}/emergency/active`);
      return result.emergency;
    },

    async getHospitalCases(options = {}) {
      const query = options.archived ? '?archived=true' : '';
      const result = await request(`${hospitalBase}/cases${query}`);
      return result.cases;
    },

    async getHospitalCase(caseId) {
      const result = await request(`${hospitalBase}/cases/${encodeURIComponent(caseId)}`);
      return result.case;
    },

    async updateCaseStatus(caseId, status) {
      const result = await request(
        `${hospitalBase}/cases/${encodeURIComponent(caseId)}/status`,
        jsonOptions('PATCH', { status })
      );
      window.dispatchEvent(new CustomEvent('janseva:cases-changed'));
      return result.case;
    },

    async markPatientArrived(caseId) {
      const result = await request(
        `${hospitalBase}/cases/${encodeURIComponent(caseId)}/arrival`,
        { method: 'PATCH' }
      );
      window.dispatchEvent(new CustomEvent('janseva:cases-changed'));
      return result.case;
    },

    async archiveCase(caseId) {
      const result = await request(
        `${hospitalBase}/cases/${encodeURIComponent(caseId)}/archive`,
        { method: 'PATCH' }
      );
      window.dispatchEvent(new CustomEvent('janseva:cases-changed'));
      return result.case;
    },
  };
})();
