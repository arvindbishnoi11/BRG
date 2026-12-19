import * as F from './cloud.js'
const app=F.initializeApp({
 apiKey:'AIzaSyB8QDGaDUUic1U9Z_mtA_JptD9VQWdA7uw',
 authDomain:'brggame-29300.firebaseapp.com',
 databaseURL:'https://brggame-29300-default-rtdb.firebaseio.com',
 projectId:'brggame-29300',storageBucket:'brggame-29300.firebasestorage.app',
 messagingSenderId:'585900670329',appId:'1:585900670329:web:501e690d03a0550c8f43a8',measurementId:'G-MSV3RRDHGH'
})
export const auth=F.getAuth(app),db=F.getDatabase(app),path=s=>F.ref(db,'arena/'+s)
export const read=async s=>(await F.get(path(s))).val(),write=(s,v)=>F.set(path(s),v)
export {F}
