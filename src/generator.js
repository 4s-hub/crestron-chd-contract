#!/usr/bin/env node

import crypto from 'crypto';

/**
 * Generates a deterministic uppercase hex hash based on a seed string.
 * This guarantees stable internal symbol mapping across builds.
 */
function getDeterministicHash(seed) {
  return crypto.createHash('md5').update(seed).digest('hex').toUpperCase();
}

/**
 * Builds .chd Extender with True SIMPL Folder Tree Hierarchy
 */
export function buildChdContent(projectName, pages, contractIdBase64) {
  let chd = '';

  chd += `[\nObjTp=FSgntr\nSgntr=CHD\nRelVrs=1\nSchema=1\nCrestronConstruct=1.5001.43.0\n]\n`;

  const nowUtc = new Date().toISOString().replace('T', ' ').slice(0, 23);
  chd += `[\nObjTp=Hd\nSchema=1\nProjectFile=${projectName}.cuip\nContractID=${contractIdBase64}\nCEProjectVer=1.0.0.0\nDateTimeUTC=${nowUtc}\n]\n`;

  let folderHandleCounter = 1000;
  const pageFolderHandles = new Map();

  pages.forEach(page => {
    const pageFolderHandle = folderHandleCounter++;
    pageFolderHandles.set(page.pageName, pageFolderHandle);

    page.components.forEach(comp => {
      const joinId = comp.joinId;
      const digInCount = comp.digitalInputs.size > 0 ? comp.digitalInputs.size + 8 : 0;
      const digOutCount = comp.digitalOutputs.size > 0 ? comp.digitalOutputs.size + 8 : 0;
      const anInCount = comp.analogInputs.size > 0 ? comp.analogInputs.size + 11 : 0;
      const anOutCount = comp.analogOutputs.size > 0 ? comp.analogOutputs.size + 11 : 0;
      const serInCount = comp.serialInputs.size > 0 ? comp.serialInputs.size + 2 : 0;
      const serOutCount = comp.serialOutputs.size > 0 ? comp.serialOutputs.size + 2 : 0;

      // Deterministic filename derivation based on project, component name, and join ID
      const smplCName = `${getDeterministicHash(`${projectName}-${comp.name}-${joinId}`)}.i7so`;

      chd += `[\nObjTp=Symbol\nName=${comp.name}\nSmplCName=${smplCName}\nHint=${comp.name} (Control Join Id ${joinId})\nCode=${joinId}\nSMWRev=4.28.00\nExpand=expand_randomly\n`;
      chd += `MinVariableInputs=${digInCount}\nMaxVariableInputs=${digInCount}\n`;
      chd += `MinVariableOutputs=${digOutCount}\nMaxVariableOutputs=${digOutCount}\n`;
      chd += `MinVariableInputsList2=${anInCount}\nMaxVariableInputsList2=${anInCount}\n`;
      chd += `MinVariableOutputsList2=${anOutCount}\nMaxVariableOutputsList2=${anOutCount}\n`;
      chd += `MinVariableInputsList3=${serInCount}\nMaxVariableInputsList3=${serInCount}\n`;
      chd += `MinVariableOutputsList3=${serOutCount}\nMaxVariableOutputsList3=${serOutCount}\n`;
      chd += `NumFixedParams=1\nParamCue1=ControlJoinId\nParamSigType1=UI_RO_String\nControlJoinId=${joinId}d\n`;
      chd += `MPp=1\nPp1=${joinId}\nChdH=${joinId}\nRender=8\n`;

      if (digInCount > 0) {
        for (let i = 1; i <= 6; i++) {
          chd += `InputCue${i}=[~UNUSED${i === 3 || i === 6 ? '2' : ''}~]\nInputSigType${i}=Digital\nSmplCInputCue${i}=${getDeterministicHash(`${comp.name}-Input-Gap-${i}`)}\n`;
        }
        chd += `InputCue7=[~BeginGroup~] Press\nSmplCInputCue7=${getDeterministicHash(`${comp.name}-Input-Group-Press-Begin`)}\nInputSigType7=Digital\n`;
        Array.from(comp.digitalInputs).forEach((sig, idx) => {
          const cueNum = idx + 8;
          chd += `InputCue${cueNum}=${sig}\nInputSigType${cueNum}=Digital\nSmplCInputCue${cueNum}=${getDeterministicHash(`${comp.name}-digital-in-${sig}`)}\nInputToolTip${cueNum}=${sig}\n`;
        });
        const endCue = comp.digitalInputs.size + 8;
        chd += `InputCue${endCue}=[~EndGroup~]\nSmplCInputCue${endCue}=${getDeterministicHash(`${comp.name}-Input-Group-Press-End`)}\nInputSigType${endCue}=Digital\n`;
      }

      if (digOutCount > 0) {
        for (let i = 1; i <= 6; i++) {
          chd += `OutputCue${i}=[~UNUSED${i === 3 || i === 6 ? '2' : ''}~]\nOutputSigType${i}=Digital\nSmplCOutputCue${i}=${getDeterministicHash(`${comp.name}-Output-Gap-${i}`)}\n`;
        }
        chd += `OutputCue7=[~BeginGroup~] Press\nSmplCOutputCue7=${getDeterministicHash(`${comp.name}-Output-Group-Press-Begin`)}\nOutputSigType7=Digital\n`;
        Array.from(comp.digitalOutputs).forEach((sig, idx) => {
          const cueNum = idx + 8;
          chd += `OutputCue${cueNum}=${sig}\nOutputSigType${cueNum}=Digital\nSmplCOutputCue${cueNum}=${getDeterministicHash(`${comp.name}-digital-out-${sig}`)}\nOutputToolTip${cueNum}=${sig}\n`;
        });
        const endCue = comp.digitalOutputs.size + 8;
        chd += `OutputCue${endCue}=[~EndGroup~]\nSmplCOutputCue${endCue}=${getDeterministicHash(`${comp.name}-Output-Group-Press-End`)}\nOutputSigType${endCue}=Digital\n`;
      }

      if (anInCount > 0) {
        for (let i = 1; i <= 9; i++) {
          chd += `InputList2Cue${i}=[~UNUSED${i === 3 || i === 6 || i === 9 ? '2' : ''}~]\nInputList2SigType${i}=Analog\nSmplCInputList2Cue${i}=${getDeterministicHash(`${comp.name}-List2Input-Gap-${i}`)}\n`;
        }
        chd += `InputList2Cue10=[~BeginGroup~] Lower Touch\nSmplCInputList2Cue10=${getDeterministicHash(`${comp.name}-List2Input-Group-Begin`)}\nInputList2SigType10=Analog\n`;
        Array.from(comp.analogInputs).forEach((sig, idx) => {
          const cueNum = idx + 11;
          chd += `InputList2Cue${cueNum}=${sig}\nInputList2SigType${cueNum}=Analog\nSmplCInputList2Cue${cueNum}=${getDeterministicHash(`${comp.name}-analog-in-${sig}`)}\nInput2ToolTip${cueNum}=${sig}\n`;
        });
        const endCue = comp.analogInputs.size + 11;
        chd += `InputList2Cue${endCue}=[~EndGroup~]\nSmplCInputList2Cue${endCue}=${getDeterministicHash(`${comp.name}-List2Input-Group-End`)}\nInputList2SigType${endCue}=Analog\n`;
      }

      if (anOutCount > 0) {
        for (let i = 1; i <= 9; i++) {
          chd += `OutputList2Cue${i}=[~UNUSED${i === 3 || i === 6 || i === 9 ? '2' : ''}~]\nOutputList2SigType${i}=Analog\nSmplCOutputList2Cue${i}=${getDeterministicHash(`${comp.name}-List2Output-Gap-${i}`)}\n`;
        }
        chd += `OutputList2Cue10=[~BeginGroup~] Lower Touch\nSmplCOutputList2Cue10=${getDeterministicHash(`${comp.name}-List2Output-Group-Begin`)}\nOutputList2SigType10=Analog\n`;
        Array.from(comp.analogOutputs).forEach((sig, idx) => {
          const cueNum = idx + 11;
          chd += `OutputList2Cue${cueNum}=${sig}\nOutputList2SigType${cueNum}=Analog\nSmplCOutputList2Cue${cueNum}=${getDeterministicHash(`${comp.name}-analog-out-${sig}`)}\nOutput2ToolTip${cueNum}=${sig}\n`;
        });
        const endCue = comp.analogOutputs.size + 11;
        chd += `OutputList2Cue${endCue}=[~EndGroup~]\nSmplCOutputList2Cue${endCue}=${getDeterministicHash(`${comp.name}-List2Output-Group-End`)}\nOutputList2SigType${endCue}=Analog\n`;
      }

      if (serInCount > 0) {
        chd += `InputList3Cue1=[~BeginGroup~] Strings\nSmplCInputList3Cue1=${getDeterministicHash(`${comp.name}-List3Input-Group-Begin`)}\nInputList3SigType1=Serial\n`;
        Array.from(comp.serialInputs).forEach((sig, idx) => {
          const cueNum = idx + 2;
          chd += `InputList3Cue${cueNum}=${sig}\nInputList3SigType${cueNum}=Serial\nSmplCInputList3Cue${cueNum}=${getDeterministicHash(`${comp.name}-serial-in-${sig}`)}\nInput3ToolTip${cueNum}=${sig}\n`;
        });
        const endCue = comp.serialInputs.size + 2;
        chd += `InputList3Cue${endCue}=[~EndGroup~]\nSmplCInputList3Cue${endCue}=${getDeterministicHash(`${comp.name}-List3Input-Group-End`)}\nInputList3SigType${endCue}=Serial\n`;
      }

      if (serOutCount > 0) {
        chd += `OutputList3Cue1=[~BeginGroup~] Strings\nSmplCOutputList3Cue1=${getDeterministicHash(`${comp.name}-List3Output-Group-Begin`)}\nOutputList3SigType1=Serial\n`;
        Array.from(comp.serialOutputs).forEach((sig, idx) => {
          const cueNum = idx + 2;
          chd += `OutputList3Cue${cueNum}=${sig}\nOutputList3SigType${cueNum}=Serial\nSmplCOutputList3Cue${cueNum}=${getDeterministicHash(`${comp.name}-serial-out-${sig}`)}\nOutput3ToolTip${cueNum}=${sig}\n`;
        });
        const endCue = comp.serialOutputs.size + 2;
        chd += `OutputList3Cue${endCue}=[~EndGroup~]\nSmplCOutputList3Cue${endCue}=${getDeterministicHash(`${comp.name}-List3Output-Group-End`)}\nOutputList3SigType${endCue}=Serial\n`;
      }

      chd += `]\n`;
      chd += `[\nObjTp=Dp\nTp=1\nHD=TRUE\nNF=1\nDNF=1\nEncFmt=0\nDVLF=1\nSgn=0\nH=${joinId}\nDV=${joinId}d\n]\n`;
      chd += `[\nObjTp=CHD\nH=${joinId}\nChdCode=${joinId}\nParentChdFolder=${pageFolderHandle}\n]\n`;
    });
  });

  pages.forEach(page => {
    const pHandle = pageFolderHandles.get(page.pageName);
    chd += `[\nObjTp=Folder\nName=${page.pageName}\nHint=${page.pageName} Page\nH=${pHandle}\nParentChdFolder=0\nMaxChildren=${page.components.length}\n`;
    page.components.forEach((comp, idx) => {
      chd += `Order${idx + 1}=CHD\nChild${idx + 1}=${comp.joinId}\n`;
    });
    chd += `]\n`;
  });

  chd += `[\nObjTp=Folder\nName=_reserved_\nHint=reserved to define hierarchy directly under the touch screen\nH=0\nParentChdFolder=0\nMaxChildren=${pages.length}\n`;
  pages.forEach((page, idx) => {
    const pHandle = pageFolderHandles.get(page.pageName);
    chd += `Order${idx + 1}=Folder\nChild${idx + 1}=${pHandle}\n`;
  });
  chd += `]\n;;;;;;;;;;;;;;;;\n`;

  return chd;
}

/**
 * Builds official Contract Schema (.cse2j)
 */
export function buildCse2jContent(projectName, pages) {
  const schema = {
    name: projectName,
    timestamp: new Date().toISOString(),
    version: "1.0.0.0",
    schema_version: 1,
    extra_value: "",
    signals: { states: { boolean: {}, numeric: {}, string: {} }, events: { boolean: {}, numeric: {}, string: {} } }
  };
  for (const page of pages) for (const comp of page.components) {
    const sId = String(comp.joinId);
    const prefix = `${comp.pageName !== "Root" ? comp.pageName + "." : ""}${comp.name.replace(/\s+/g, '')}`;
    const stateB = schema.signals.states.boolean[sId] ||= {};
    const stateN = schema.signals.states.numeric[sId] ||= {};
    const stateS = schema.signals.states.string[sId] ||= {};
    let join = 3;
    for (const sig of comp.digitalOutputs) {
      const key = `${prefix}.${sig}`;
      schema.signals.events.boolean[key] = { joinId: join++, smartObjectId: comp.joinId };
    }
    // Feedback states are defined only by explicit *-in attributes. This prevents
    // inferred output states from colliding with the actual feedback cue list.
    join = 3;
    for (const sig of comp.digitalInputs) stateB[String(join++)] = `${prefix}.${sig}`;
    join = 4;
    for (const sig of comp.analogOutputs) {
      const key = `${prefix}.${sig}`;
      schema.signals.events.numeric[key] = { joinId: join++, smartObjectId: comp.joinId };
    }
    join = 4;
    for (const sig of comp.analogInputs) stateN[String(join++)] = `${prefix}.${sig}`;
    join = 1;
    for (const sig of comp.serialOutputs) {
      const key = `${prefix}.${sig}`;
      schema.signals.events.string[key] = { joinId: join++, smartObjectId: comp.joinId };
    }
    join = 1;
    for (const sig of comp.serialInputs) stateS[String(join++)] = `${prefix}.${sig}`;
    if (!Object.keys(stateB).length) delete schema.signals.states.boolean[sId];
    if (!Object.keys(stateN).length) delete schema.signals.states.numeric[sId];
    if (!Object.keys(stateS).length) delete schema.signals.states.string[sId];
  }
  return JSON.stringify(schema, null, 2);
}

