let coursesCache=null; let expiresAt=0;
export function getCoursesCache(){if(Date.now()>expiresAt){coursesCache=null;return null;}return coursesCache;}
export function setCoursesCache(value){coursesCache=value;expiresAt=Date.now()+5*60*1000;}
export function invalidateCoursesCache(){coursesCache=null;expiresAt=0;}
