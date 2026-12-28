cd /tmp/src
c(){ git -C $1 ls-tree -r HEAD --name-only -z | grep -zE "$2" > $1.l2; git -C $1 checkout -q HEAD --pathspec-from-file=$PWD/$1.l2 --pathspec-file-nul; echo done $1; }
c sgossner__VSCO-2-CE 'Flute/(susvib|susNV)' &
c sfzinstruments__SMDrums '/(Kik_Stereo|Snare65_Reg_Stereo|SideStick_Stereo|Tom[124])/RR[12]/[0-9]*[05]_.*\.wav$|/(Kik_Stereo|Snare65_Reg_Stereo)/RR[12]/[0-9]*[28]_.*\.wav$' & wait
