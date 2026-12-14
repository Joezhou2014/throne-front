'use strict';
var TD = globalThis.TD = globalThis.TD || {};
TD.WC3_ANIM_META = {
  "kobold": {
    "model": "Kobold",
    "sheet": "assets/anim-kobold.png",
    "bounds": {
      "x": -16.340450286865234,
      "y": -1.7709999084472656,
      "z": 32.33390426635742,
      "r": 103.4890022277832
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 1667,
        "end": 2667,
        "duration": 1
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 7000,
        "end": 8000,
        "duration": 1
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 8333,
        "end": 10000,
        "duration": 1.667
      }
    ]
  },
  "gnoll": {
    "model": "Gnoll",
    "sheet": "assets/anim-gnoll.png",
    "bounds": {
      "x": 84.85784721374512,
      "y": -26.77349853515625,
      "z": -85.73200225830078,
      "r": 232.0219955444336
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 140967,
        "end": 142033,
        "duration": 1.066
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 15167,
        "end": 16000,
        "duration": 0.833
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 17167,
        "end": 19500,
        "duration": 2.333
      }
    ]
  },
  "gnollarcher": {
    "model": "GnollArcher",
    "sheet": "assets/anim-gnollarcher.png",
    "bounds": {
      "x": 42.69610023498535,
      "y": -12.683551788330078,
      "z": -24.392494201660156,
      "r": 160.3395004272461
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 142500,
        "end": 143567,
        "duration": 1.067
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 16367,
        "end": 17867,
        "duration": 1.5
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 18700,
        "end": 21033,
        "duration": 2.333
      }
    ]
  },
  "bandit": {
    "model": "Bandit",
    "sheet": "assets/anim-bandit.png",
    "bounds": {
      "x": 5.233001708984375,
      "y": -3.9572982788085938,
      "z": 56.71345138549805,
      "r": 104.98500061035156
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 17667,
        "end": 18467,
        "duration": 0.8
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 12500,
        "end": 13500,
        "duration": 1
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 21333,
        "end": 24367,
        "duration": 3.034
      }
    ]
  },
  "murloc": {
    "model": "Murloc",
    "sheet": "assets/anim-murloc.png",
    "bounds": {
      "x": 20.73560333251953,
      "y": 24.023099899291992,
      "z": 64.47740173339844,
      "r": 120.46540069580078
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 2000,
        "end": 2667,
        "duration": 0.667
      },
      {
        "state": "attack",
        "sequence": "Attack Spell",
        "start": 6167,
        "end": 7500,
        "duration": 1.333
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 14500,
        "end": 16167,
        "duration": 1.667
      }
    ]
  },
  "skeleton": {
    "model": "Skeleton",
    "sheet": "assets/anim-skeleton.png",
    "bounds": {
      "x": 22.154251098632812,
      "y": -9.802803039550781,
      "z": 12.246002197265625,
      "r": 117.94000244140625
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 19333,
        "end": 20500,
        "duration": 1.167
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 16667,
        "end": 17667,
        "duration": 1
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 20967,
        "end": 26000,
        "duration": 5.033
      }
    ]
  },
  "skeletonarcher": {
    "model": "SkeletonArcher",
    "sheet": "assets/anim-skeletonarcher.png",
    "bounds": {
      "x": 21.25400161743164,
      "y": -21.87470245361328,
      "z": 26.06800079345703,
      "r": 134.93599700927734
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 19333,
        "end": 20500,
        "duration": 1.167
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 16667,
        "end": 17667,
        "duration": 1
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 20967,
        "end": 26000,
        "duration": 5.033
      }
    ]
  },
  "spider": {
    "model": "Spider",
    "sheet": "assets/anim-spider.png",
    "bounds": {
      "x": 28.496498107910156,
      "y": -0.7876472473144531,
      "z": -24.696502685546875,
      "r": 193.25350189208984
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 3333,
        "end": 4000,
        "duration": 0.667
      },
      {
        "state": "attack",
        "sequence": "Attack - 2",
        "start": 13333,
        "end": 14833,
        "duration": 1.5
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 23333,
        "end": 24500,
        "duration": 1.167
      }
    ]
  },
  "harpy": {
    "model": "Harpy",
    "sheet": "assets/anim-harpy.png",
    "bounds": {
      "x": -42.74899864196777,
      "y": 1.8722496032714844,
      "z": -417.11349868774414,
      "r": 524.7694969177246
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk - 1",
        "start": 1833,
        "end": 2833,
        "duration": 1
      },
      {
        "state": "attack",
        "sequence": "Attack - 2",
        "start": 10333,
        "end": 11667,
        "duration": 1.334
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 12667,
        "end": 15167,
        "duration": 2.5
      }
    ]
  },
  "timberwolf": {
    "model": "TimberWolf",
    "sheet": "assets/anim-timberwolf.png",
    "bounds": {
      "x": 2.8550033569335938,
      "y": 14.290950775146484,
      "z": 45.247901916503906,
      "r": 131.74610137939453
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 7500,
        "end": 8400,
        "duration": 0.9
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 31267,
        "end": 31933,
        "duration": 0.666
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 70000,
        "end": 72667,
        "duration": 2.667
      }
    ]
  },
  "darktroll": {
    "model": "DarkTroll",
    "sheet": "assets/anim-darktroll.png",
    "bounds": {
      "x": -28.069602966308594,
      "y": 43.63734817504883,
      "z": 54.10815238952637,
      "r": 112.53885078430176
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk - 1",
        "start": 138333,
        "end": 139167,
        "duration": 0.834
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 11667,
        "end": 13167,
        "duration": 1.5
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 13667,
        "end": 16667,
        "duration": 3
      }
    ]
  },
  "icetroll": {
    "model": "IceTroll",
    "sheet": "assets/anim-icetroll.png",
    "bounds": {
      "x": -28.069602966308594,
      "y": 43.63734817504883,
      "z": 54.10815238952637,
      "r": 112.53885078430176
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk - 1",
        "start": 138333,
        "end": 139167,
        "duration": 0.834
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 11667,
        "end": 13167,
        "duration": 1.5
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 13667,
        "end": 16667,
        "duration": 3
      }
    ]
  },
  "brigand": {
    "model": "BanditSpearThrower",
    "sheet": "assets/anim-brigand.png",
    "bounds": {
      "x": -6.592350006103516,
      "y": -15.110601425170898,
      "z": 51.691200256347656,
      "r": 100.05879974365234
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 17667,
        "end": 18467,
        "duration": 0.8
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 12500,
        "end": 13500,
        "duration": 1
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 21333,
        "end": 24367,
        "duration": 3.034
      }
    ]
  },
  "centaur": {
    "model": "Centaur",
    "sheet": "assets/anim-centaur.png",
    "bounds": {
      "x": 29.532249450683594,
      "y": 15.877151489257812,
      "z": 62.597450256347656,
      "r": 118.0687484741211
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 333,
        "end": 900,
        "duration": 0.567
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 6667,
        "end": 7833,
        "duration": 1.166
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 8333,
        "end": 10833,
        "duration": 2.5
      }
    ]
  },
  "centaurarcher": {
    "model": "CentaurArcher",
    "sheet": "assets/anim-centaurarcher.png",
    "bounds": {
      "x": 12.995250701904297,
      "y": 31.087848663330078,
      "z": 49.18495178222656,
      "r": 116.08905029296875
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 333,
        "end": 900,
        "duration": 0.567
      },
      {
        "state": "attack",
        "sequence": "Attack - missle",
        "start": 137333,
        "end": 138500,
        "duration": 1.167
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 8333,
        "end": 10800,
        "duration": 2.467
      }
    ]
  },
  "shaman": {
    "model": "Shaman",
    "sheet": "assets/anim-shaman.png",
    "bounds": {
      "x": 7.96820068359375,
      "y": 2.6566009521484375,
      "z": 83.9757022857666,
      "r": 140.3243007659912
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 21167,
        "end": 22033,
        "duration": 0.866
      },
      {
        "state": "attack",
        "sequence": "Attack -1",
        "start": 14967,
        "end": 16133,
        "duration": 1.166
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 17633,
        "end": 21000,
        "duration": 3.367
      }
    ]
  },
  "gargoyle": {
    "model": "Gargoyle",
    "sheet": "assets/anim-gargoyle.png",
    "bounds": {
      "x": -6.126251220703125,
      "y": -1.613494873046875,
      "z": 14.510498046875,
      "r": 349.47650146484375
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk - 1",
        "start": 1833,
        "end": 2833,
        "duration": 1
      },
      {
        "state": "attack",
        "sequence": "Attack - 2",
        "start": 10333,
        "end": 11667,
        "duration": 1.334
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 20000,
        "end": 21667,
        "duration": 1.667
      }
    ]
  },
  "grunt": {
    "model": "grunt",
    "sheet": "assets/anim-grunt.png",
    "bounds": {
      "x": -0.329498291015625,
      "y": 1.5909957885742188,
      "z": 81.97240447998047,
      "r": 153.15560150146484
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "walk",
        "start": 667,
        "end": 1333,
        "duration": 0.666
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 5133,
        "end": 6100,
        "duration": 0.967
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 6833,
        "end": 8400,
        "duration": 1.567
      }
    ]
  },
  "wolfrider": {
    "model": "Wolfrider",
    "sheet": "assets/anim-wolfrider.png",
    "bounds": {
      "x": 14.759506225585938,
      "y": -12.39950180053711,
      "z": 91.16679763793945,
      "r": 154.78519821166992
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 7500,
        "end": 8000,
        "duration": 0.5
      },
      {
        "state": "attack",
        "sequence": "Attack -1",
        "start": 31000,
        "end": 32000,
        "duration": 1
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 34667,
        "end": 36533,
        "duration": 1.866
      }
    ]
  },
  "felguard": {
    "model": "Felgaurd",
    "sheet": "assets/anim-felguard.png",
    "bounds": {
      "x": 26.113998413085938,
      "y": -21.499000549316406,
      "z": -7.6464996337890625,
      "r": 240.6024932861328
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "walk",
        "start": 667,
        "end": 1333,
        "duration": 0.666
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 6133,
        "end": 7133,
        "duration": 1
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 7867,
        "end": 10067,
        "duration": 2.2
      }
    ]
  },
  "assassin": {
    "model": "Assassin",
    "sheet": "assets/anim-assassin.png",
    "bounds": {
      "x": -23.283897399902344,
      "y": 13.467151641845703,
      "z": 32.52064895629883,
      "r": 103.23734664916992
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 26667,
        "end": 27833,
        "duration": 1.166
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 46667,
        "end": 47633,
        "duration": 0.966
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 30300,
        "end": 31300,
        "duration": 1
      }
    ]
  },
  "sapper": {
    "model": "GoblinSapper",
    "sheet": "assets/anim-sapper.png",
    "bounds": {
      "x": -15.839649200439453,
      "y": 2.7049522399902344,
      "z": 17.693649291992188,
      "r": 90.70635223388672
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 3333,
        "end": 4333,
        "duration": 1
      },
      {
        "state": "attack",
        "sequence": "Stand - 2",
        "start": 10333,
        "end": 11667,
        "duration": 1.334
      },
      {
        "state": "death",
        "sequence": "death spell",
        "start": 16667,
        "end": 19000,
        "duration": 2.333
      }
    ]
  },
  "murlochuntsman": {
    "model": "MurlocWarrior",
    "sheet": "assets/anim-murlochuntsman.png",
    "bounds": {
      "x": 20.73560333251953,
      "y": 24.023099899291992,
      "z": 64.47740173339844,
      "r": 120.46540069580078
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 2000,
        "end": 2667,
        "duration": 0.667
      },
      {
        "state": "attack",
        "sequence": "Attack Spell",
        "start": 6167,
        "end": 7500,
        "duration": 1.333
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 14500,
        "end": 16167,
        "duration": 1.667
      }
    ]
  },
  "slime": {
    "model": "SludgeMonster",
    "sheet": "assets/anim-slime.png",
    "bounds": {
      "x": 1.1095008850097656,
      "y": -0.045749664306640625,
      "z": 58.430551528930664,
      "r": 118.9275016784668
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 54367,
        "end": 55333,
        "duration": 0.966
      },
      {
        "state": "attack",
        "sequence": "Attack",
        "start": 56700,
        "end": 57667,
        "duration": 0.967
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 63967,
        "end": 66000,
        "duration": 2.033
      }
    ]
  },
  "furbolg": {
    "model": "FurbolgTracker",
    "sheet": "assets/anim-furbolg.png",
    "bounds": {
      "x": 5.178001403808594,
      "y": -8.67740249633789,
      "z": 29.571998596191406,
      "r": 135.70800018310547
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 10000,
        "end": 10667,
        "duration": 0.667
      },
      {
        "state": "attack",
        "sequence": "Attack spell",
        "start": 23333,
        "end": 24333,
        "duration": 1
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 16667,
        "end": 19667,
        "duration": 3
      }
    ]
  },
  "revenant": {
    "model": "Revenant",
    "sheet": "assets/anim-revenant.png",
    "bounds": {
      "x": 4.958499908447266,
      "y": -15.209503173828125,
      "z": 94.41655731201172,
      "r": 175.4384536743164
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 9667,
        "end": 11333,
        "duration": 1.666
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 12667,
        "end": 14333,
        "duration": 1.666
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 42000,
        "end": 51400,
        "duration": 9.4
      }
    ]
  },
  "murlocmutant": {
    "model": "MurlocMutant",
    "sheet": "assets/anim-murlocmutant.png",
    "bounds": {
      "x": 20.735652923583984,
      "y": 24.023149490356445,
      "z": 64.47740173339844,
      "r": 120.46535110473633
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 2000,
        "end": 2667,
        "duration": 0.667
      },
      {
        "state": "attack",
        "sequence": "Attack Spell",
        "start": 6167,
        "end": 7500,
        "duration": 1.333
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 14500,
        "end": 16167,
        "duration": 1.667
      }
    ]
  },
  "direwolf": {
    "model": "DireWolf",
    "sheet": "assets/anim-direwolf.png",
    "bounds": {
      "x": 2.8550033569335938,
      "y": 14.290950775146484,
      "z": 45.247901916503906,
      "r": 131.74610137939453
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 7500,
        "end": 8400,
        "duration": 0.9
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 31267,
        "end": 31933,
        "duration": 0.666
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 70000,
        "end": 72667,
        "duration": 2.667
      }
    ]
  },
  "ogrelord": {
    "model": "OgreLord",
    "sheet": "assets/anim-ogrelord.png",
    "bounds": {
      "x": 26.356002807617188,
      "y": 5.407299041748047,
      "z": 59.78660202026367,
      "r": 159.68899536132812
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 145033,
        "end": 146033,
        "duration": 1
      },
      {
        "state": "attack",
        "sequence": "Attack",
        "start": 11833,
        "end": 12833,
        "duration": 1
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 21867,
        "end": 23867,
        "duration": 2
      }
    ]
  },
  "infernal": {
    "model": "Infernal",
    "sheet": "assets/anim-infernal.png",
    "bounds": {
      "x": -2.1204986572265625,
      "y": 3.0214996337890625,
      "z": 69.46099472045898,
      "r": 191.1109962463379
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 19067,
        "end": 20400,
        "duration": 1.333
      },
      {
        "state": "attack",
        "sequence": "Attack",
        "start": 13533,
        "end": 14533,
        "duration": 1
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 29033,
        "end": 33900,
        "duration": 4.867
      }
    ]
  },
  "doomguard": {
    "model": "doomgaurd",
    "sheet": "assets/anim-doomguard.png",
    "bounds": {
      "x": 7.176994323730469,
      "y": 9.612998962402344,
      "z": 60.155006408691406,
      "r": 230.38700103759766
    },
    "animations": [
      {
        "state": "walk",
        "sequence": "Walk",
        "start": 30000,
        "end": 31000,
        "duration": 1
      },
      {
        "state": "attack",
        "sequence": "Attack - 1",
        "start": 36667,
        "end": 38000,
        "duration": 1.333
      },
      {
        "state": "death",
        "sequence": "Death",
        "start": 53333,
        "end": 55333,
        "duration": 2
      }
    ]
  }
};
