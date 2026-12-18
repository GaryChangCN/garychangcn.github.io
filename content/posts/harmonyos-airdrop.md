---
title: "只装一个鸿蒙 App，能接收 iPhone 的隔空投送吗？"
date: 2026-12-19
tags: [HarmonyOS, AirDrop]
category: 学习笔记
---

我想做一个很省事的鸿蒙 App。朋友用 iPhone 拍了张合照，点分享，选「隔空投送」，旁边就能看到我的华为手机。我点一下接收，照片进相册。下次我给他发原图，也走这条路。

麻烦的地方在「朋友」这两个字。我可以给自己的手机装软件，总不能每次收张照片，都先让对方去 App Store 下载一个。

看到 [NekoDrop](https://github.com/zheznanohana/nekodrop) 在 Windows 上做到了和 AirDrop 互传，我就想，能不能把它移植到鸿蒙上？

翻完它的源码、Google 的驱动和本机的鸿蒙 SDK，我把写界面的事先放下了。**在普通开发者能用的公开接口里，我还没找到让鸿蒙手机和 iPhone 建立这条直连通道的办法。** 这次只查了资料和代码，没接鸿蒙真机。

## 搜到了一个很像答案的常量

我在 DevEco Studio 自带的 SDK 里搜到了这个名字。

```c
NL80211_CMD_REMAIN_ON_CHANNEL
```

光看名字，似乎可以让网卡在指定的无线信道上停留一会儿。为什么我会关心这个？

想象一下，手机正连着家里的路由器，同时还要和旁边的 iPhone 直接说话。假如它们在不同的信道上，我的手机什么时候切过去，待多久，才能刚好听到对方发来的数据？两台设备得把时间和信道对上。只知道附近有一台 iPhone，解决不了这个问题。

再看一眼搜索结果的路径，文件在 `linux/nl80211.h`。它是 Linux 无线子系统里表示命令的枚举值。有了它，编译器知道我写的是什么。至于系统让不让我发这条命令、网卡接不接受，头文件都回答不了。

我用的是 HarmonyOS SDK 26.0.0.105（API 26）。把 HMS 和 OpenHarmony 的 ArkTS 声明、Native 头文件一起扫了一遍，共 3,161 个文件。先搜已知的蓝牙广播、mDNS 服务注册和 Wi-Fi P2P 连接接口，确认这些都能搜到。再看最感兴趣的几组结果。

| 检索内容 | 命中行数 | 点进去看到的内容 |
| --- | ---: | --- |
| 管理帧 | 1 | 注册帧的命令别名 |
| 信道与时序 | 4 | 驻留、取消驻留和时长常量 |
| 原始帧与监听 | 2 | 两份头文件里同一个 Radiotap 类型编号 |

有同版本 SDK 的话，可以在 Mac 上用这几行复查其中的信道相关结果。

```sh
cd /Applications/DevEco-Studio.app/Contents/sdk/default
cd openharmony/native/sysroot/usr/include
grep -n 'REMAIN_ON_CHANNEL' linux/nl80211.h
```

这 7 行都没给我一个可以从 App 调用的函数。关键词检索当然会漏掉换了名字的实现，所以我接着去看，已经能互传的项目到底向网卡要了些什么。

## NekoDrop 要的是一块什么样的网卡

[苹果的平台安全文档](https://support.apple.com/zh-cn/guide/security/sec2261183f4/web)把附近设备间的 AirDrop 传输拆成了低功耗蓝牙和苹果自己的点对点 Wi-Fi。前者参与发现设备，后者负责两端直接通信。两台手机可以都没连路由器。

在 [NekoDrop 的设计文档](https://github.com/zheznanohana/nekodrop/blob/main/docs/DESIGN.md)里，这套点对点 Wi-Fi 有个经常出现的名字，AWDL（Apple Wireless Direct Link）。我最想看的代码是它给不同网卡后端定的[一组共同要求](https://github.com/zheznanohana/nekodrop/blob/ed39c4ee53fb8e7047e60a3722489dba3e0fe662/radiocommon/include/radio_backend.h#L377-L387)。

把函数名摘出来看就很直观。后端要能开始监听（`start_monitor`）、切换信道（`set_channel`）、发出无线帧（`transmit`），还得把收到的帧交回来（`set_rx_handler`）。

这也给移植划出了一条很具体的分界线。假设我已经把文件收发代码全编译成了鸿蒙能用的库，轮到它调用 `set_channel`，我该在这个函数里填什么？

## Google 做到了，能抄多少作业

[Google 介绍 Quick Share 和 AirDrop 互通的文章](https://blog.google/security/android-quick-share-support-for-airdrop-security/)提到，互通层用了 Rust。对想移植代码的人来说，更有意思的一句话藏在 Android 内核仓库的 [Wonder 驱动注释](https://android.googlesource.com/kernel/common-modules/wonder/+/0d6a18b39d1e647c91bb14ff86c54ac4461ab859/core.h#72)里。注释专门区分了两种 Wi-Fi 聚合帧，一种由内核组装，另一种由用户态的 Mosey 守护进程组装。

顺着往下翻，[信道调度请求](https://android.googlesource.com/kernel/common-modules/wonder/+/0d6a18b39d1e647c91bb14ff86c54ac4461ab859/include/wondertap.h#91)里有两个字段，正好回答了开头的问题。

- `dwell_time_tu`，在每个信道上停留多久。
- `target_switch_time_tsf`，按网卡的时钟，打算在哪一刻切换。

再往下是[交给厂商实现的回调](https://android.googlesource.com/kernel/common-modules/wonder/+/0d6a18b39d1e647c91bb14ff86c54ac4461ab859/include/wondertap.h#681)，可以提交调度请求、读取网卡时钟。这几处代码把用户态程序、内核和硬件厂商串了起来。至于不同机型实际用上了哪些能力，我没有完整的 Mosey 源码，也没做无线抓包，没法逐一确认。

回到鸿蒙，哪怕我把上层逻辑也用 Rust 写一遍，最后还是得有人替我安排这张信道时间表。

## 鸿蒙底层有，应用就能用吗

在 OpenHarmony 里搜 `SendActionFrame`，倒真能找到[发送和接收 Wi-Fi 管理帧的接口](https://github.com/openharmony/drivers_interface/blob/74caef74888bc73eecd3719e59f09b7e4b4e9d6f/wlan/chip/v3_0/IChipIface.idl#L312-L339)。有意思的是，顺着同一个函数名往下找，能看到两种结果。

[Netlink 后端](https://github.com/openharmony/drivers_peripheral/blob/448a669f3555f90d042e3f7dd02972a9478381da/wlan/client/src/netlink/netlink_cmd_adapter.c#L3386-L3468)会准备消息、提交发送请求。[SBuf 后端](https://github.com/openharmony/drivers_peripheral/blob/448a669f3555f90d042e3f7dd02972a9478381da/wlan/client/src/sbuf/sbuf_cmd_adapter.c#L1156-L1171)则把参数挨个标成未使用，最后直接返回 `RET_CODE_NOT_SUPPORT`。

再看一个更接近应用的问题。能不能让系统给我推荐个信道？[Wi-Fi 服务里的 Hid2dGetRecommendChannel](https://github.com/openharmony/communication_wifi/blob/bfcd15f43dcece5944c43e638d7dc9b16d9e5125/wifi/services/wifi_standard/wifi_framework/wifi_manage/wifi_p2p_sa/wifi_p2p_service_impl.cpp#L1302-L1315) 一进来就检查调用者是不是软总线服务的 UID，然后还要检查进程身份。在普通 App 里写一段 C++，调用者的 UID 也不会跟着变。

所以读到一个接口，我现在会多问三句。手上这台设备实现了吗？我的应用有权调用吗？即使能发管理帧，承载照片的数据帧又怎么收发？

这里看的都是 OpenHarmony 公开代码。零售版华为手机具体用了哪个后端、有没有额外的系统服务，还得单独核实。**如果系统能替应用建好兼容的点对点链路，那我连一个控制网卡的接口都不用申请。** 这是我最希望在华为开发文档里找到的能力。

还有一条看起来挺近的路。iOS 26 开始支持 Wi-Fi Aware，OpenHarmony 的[驱动接口](https://github.com/openharmony/drivers_interface/blob/74caef74888bc73eecd3719e59f09b7e4b4e9d6f/wlan/chip/v3_0/IChipIface.idl#L370-L503)里也有它的另一个名字 NAN。不过，苹果在 [TN3111](https://developer.apple.com/documentation/technotes/tn3111-ios-wifi-api-overview) 里把 Wi-Fi Aware 和自家的点对点 Wi-Fi 分开列了。即便两边的 App 可以用同一套标准通信，我还得确认 iPhone 系统的「隔空投送」会主动来连。到目前为止，我没找到这一步的公开验证记录。

## 那能不能先假装自己是一台 Mac

我还想做个小实验。给最开始的需求松一个条件，先让两台设备连上同一个路由器。既然已经能通过局域网通信，能不能只模拟 AirDrop 的服务发现、握手和收文件这几步？

这个实验最容易踩的坑，恰恰是用 Mac 测成功了。Mac 自己就会 AirDrop，两台设备连着同一个 Wi-Fi，也完全可能另外建了一条直连通道。

所以我会先用系统原生的隔空投送传一张测试图，确认设备和可见性设置正常。然后让实验接收程序只在普通局域网接口上提供服务，区分它和 Mac 自带的接收端，同时观察局域网和 AWDL 两边的流量。每一步都留一个能核对的结果。

1. iPhone 的隔空投送列表里，能看到实验接收端的名字吗？
2. 点这个名字，实验程序能从局域网接口收到对应的请求吗？
3. 点接收后，文件是否完整地从这个接口传来，和原文件的 SHA-256 一样吗？

这组实验还没做。即使三步都通过，也只验证了同一局域网下、从 iPhone 发到实验程序这一个方向。反向发送得再测一次。

我最初想解决的是朋友拍完合照，站在路边就能把照片发给我。要是最后还得先问一句「你连的哪个 Wi-Fi」，那离我想做的 App 就还差这一步。
