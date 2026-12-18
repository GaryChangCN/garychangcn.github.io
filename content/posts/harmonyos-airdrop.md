---
title: "分析 鸿蒙 app 能否兼容 airdrop"
date: 2026-12-19
tags: [HarmonyOS, AirDrop]
category: 学习笔记
---

我想做一个很省事的鸿蒙 App。朋友用 iPhone 拍了张合照，点分享，选「隔空投送」，旁边就能看到我的华为手机。我点一下接收，照片进相册。下次我给他发原图，也走这条路。

麻烦的地方在「朋友」这两个字。我可以给自己的手机装软件，总不能每次收张照片，都先让对方去 App Store 下载一个。

看到 [NekoDrop](https://github.com/zheznanohana/nekodrop) 在 Windows 上做到了和 AirDrop 互传，我就想，能不能把它移植到鸿蒙上？

**结论先写在前面。** 如果只允许在鸿蒙端安装一个普通开发者签名的应用包（HAP），我还没找到通过公开接口与原生 AirDrop 双向直传文件的完整路径。最值得先验证的，是普通应用能否请系统替它建立苹果设备认可的点对点 Wi-Fi 链路。

这次我查了公开文档、开源项目和本机的 HarmonyOS API 26 SDK。没有接鸿蒙真机，也没有对商用手机的驱动和固件做测试。下面我会把能从代码里读出来的东西，和需要两台手机才能回答的问题分开。

## 怎样才算兼容 AirDrop

如果只想把照片从 iPhone 送到华为手机，[鸿蒙星河互联](https://apps.apple.com/cn/app/id6753906811) 已经提供了文件互传功能。我要解决的恰好是另一个场景，朋友的手机上什么都不装，甚至不知道我用的是什么软件。

为了方便判断，我给第一版定了几个条件。

- 苹果端只用系统分享面板，允许临时开启「所有人，限时 10 分钟」。先不做「仅限联系人」。
- 鸿蒙端允许应用保持前台。手机保留出厂系统，不需要系统签名、Root、外接网卡或电脑中转。
- 双方都开着蓝牙和 Wi-Fi，不要求连上同一个热点。一次传一份文件，两个方向都要能收到、拒收和重试。

[![两端的应用层、文件协商与点对点链路，蓝色标出鸿蒙端缺少的公开接口](/images/harmonyos-airdrop/architecture.svg)](/images/harmonyos-airdrop/architecture.svg)

图里左边是 iPhone，右边是我设想的鸿蒙实现。横向看，同一层的两端要说得通。纵向看，上层得有办法调用下一层。中间那条「文件协商」的虚线尤其容易误读，它表示双方交换的内容，真正的数据还得经过下面的无线链路。

[苹果的平台安全文档](https://support.apple.com/zh-cn/guide/security/sec2261183f4/web)把附近设备间的 AirDrop 传输拆成了低功耗蓝牙和苹果自己的点对点 Wi-Fi。前者参与发现设备，后者负责两端直接通信。两台手机可以都没连路由器。

社区研究把这套无线链路称为 AWDL（Apple Wireless Direct Link）。假如鸿蒙系统已经能建好链路，App 只需要拿到可用的网络接口。假如系统没有代办这件事，开发者就要自己处理无线帧和信道同步。这两种设计，对第三方应用的权限要求相差很大。

## 点一下隔空投送，照片走了哪几步

我按 [owly 的协议记录](https://github.com/t4t5/owly/blob/main/docs/SPEC.md) 和 [OpenDrop 的接收端实现](https://github.com/seemoo-lab/opendrop/blob/master/opendrop/server.py)，把一次接收文件的主要交互画了出来。这是社区实现观察到的一条成功路径。苹果没有承诺每个系统版本都保持这些细节，图中也省略了重试、连接复用和联系人身份校验。

[![隔空投送时序图，从 BLE 唤醒、AWDL 同步、mDNS 和 TLS 到识别设备、确认与上传](/images/harmonyos-airdrop/sequence.svg)](/images/harmonyos-airdrop/sequence.svg)

这里有三个都可以叫「发现」的动作，调试的时候得把它们分开。

**第一步，附近有没有人在分享。** 发送端发出低功耗蓝牙广播，接收端据此决定要不要参与后面的通信。能扫到广播，最多说明附近有设备在发信号。此时连照片该发往哪个 IP 地址都还不知道。

**第二步，接收服务在哪儿。** 两端完成无线同步后，在这条链路上用 IPv6 链路本地地址通信。发送端用 mDNS 查找 `_airdrop._tcp.local.` 服务。SRV 记录给出目标主机和端口，AAAA 记录给出 IPv6 地址。链路本地地址还有个容易忽略的条件，使用时必须知道它属于哪个网络接口。把从一个接口发现的地址拿到另一个接口上连接，目的地就可能完全不同。

**第三步，分享面板里显示谁。** 在这套实现里，发送端通过 TLS 建立加密连接，向接收端发起 `/Discover` 请求，取得设备名称等信息。用户选中对方后，`/Ask` 才把文件信息发过去，等对方同意，再通过 `/Upload` 发送内容。

这就有了一个很实用的排查顺序。蓝牙有信号、mDNS 没回应，先查两端是否真的在同一条链路上。能解析地址、列表里却没有设备，再查连接、TLS 和 `/Discover`。接收方已经弹出了文件名，就可以把注意力放到用户确认、上传和落盘上。

## 把 NekoDrop 移过来，先卡在哪个函数

在 [NekoDrop 的设计文档](https://github.com/zheznanohana/nekodrop/blob/main/docs/DESIGN.md)里，有一层专门处理 AWDL。我最想看的代码是它给不同网卡后端定的[一组共同要求](https://github.com/zheznanohana/nekodrop/blob/ed39c4ee53fb8e7047e60a3722489dba3e0fe662/radiocommon/include/radio_backend.h#L377-L387)。

把函数名摘出来看就很直观。后端要能开始监听（`start_monitor`）、切换信道（`set_channel`）、发出无线帧（`transmit`），还得把收到的帧交回来（`set_rx_handler`）。

这也给移植划出了一条很具体的分界线。假设我已经把文件收发代码全编译成了鸿蒙能用的库，轮到它调用 `set_channel`，我该在这个函数里填什么？

[这篇对 AWDL 的研究](https://arxiv.org/abs/1808.03156) 解释了为什么要控制信道。两端通过管理帧交换时钟和信道安排，约好哪些时间可以互相听见。论文在当时的设备上观察到，一个可用窗口长 16 个时间单位，每单位 1,024 微秒，合计约 16.4 毫秒。这是理解调度精度的量级参考，不能直接当成所有新机型的固定参数。

[![两台单无线电设备在四段时间里的信道安排，仅第三段同时位于信道 6](/images/harmonyos-airdrop/channels.svg)](/images/harmonyos-airdrop/channels.svg)

举个简化的例子。假设每台设备同一时刻只能听一个信道，图里的两台设备都能用信道 6 和 44。第一段时间 A 在 6，B 在 44。第二段它们刚好交换，还是听不见。只有第三段，两边都在 6，才有机会传数据。

现在再看 `set_channel`，只填一个信道号还不够。假如系统晚了一段时间才执行切换，另一台设备可能已经走了。应用还需要知道什么时候切、能停留多久，以及收到的数据帧能否交给自己的协议栈。

## Google 的 Quick Share 为什么能做

[Google 介绍 Quick Share 和 AirDrop 互通的文章](https://blog.google/security/android-quick-share-support-for-airdrop-security/)提到，互通层用了 Rust。对想移植代码的人来说，更有意思的一句话藏在 Android 内核仓库的 [Wonder 驱动注释](https://android.googlesource.com/kernel/common-modules/wonder/+/0d6a18b39d1e647c91bb14ff86c54ac4461ab859/core.h#72)里。注释专门区分了两种 Wi-Fi 聚合帧，一种由内核组装，另一种由用户态的 Mosey 守护进程组装。

顺着往下翻，[信道调度请求](https://android.googlesource.com/kernel/common-modules/wonder/+/0d6a18b39d1e647c91bb14ff86c54ac4461ab859/include/wondertap.h#91)里有两个字段，正好对应前面那张信道图。

- `dwell_time_tu`，在每个信道上停留多久。
- `target_switch_time_tsf`，按网卡的时钟，打算在哪一刻切换。

再往下是[交给厂商实现的回调](https://android.googlesource.com/kernel/common-modules/wonder/+/0d6a18b39d1e647c91bb14ff86c54ac4461ab859/include/wondertap.h#681)，可以提交调度请求、读取网卡时钟。这几处代码把用户态程序、内核和硬件厂商串了起来。至于不同机型实际用上了哪些能力，我没有完整的 Mosey 源码，也没做无线抓包，没法逐一确认。

Wonder 里还可以分别找到 [Action 管理帧的接收过滤](https://android.googlesource.com/kernel/common-modules/wonder/+/0d6a18b39d1e647c91bb14ff86c54ac4461ab859/mac80211.c#209)、[数据帧的接收处理](https://android.googlesource.com/kernel/common-modules/wonder/+/0d6a18b39d1e647c91bb14ff86c54ac4461ab859/mac80211.c#469)和[发送入口](https://android.googlesource.com/kernel/common-modules/wonder/+/0d6a18b39d1e647c91bb14ff86c54ac4461ab859/mac80211.c#667)。前面是两端怎么约时间，后面才涉及数据怎么进出网卡。只找到一个能发管理帧的函数，还不能回答照片怎么传。

这里还有一个版本号容易看错。[Google 的互通扩展更新记录](https://support.google.com/product-documentation/answer/17303423?hl=en) 在 1.0.980159239 里提到 Wonder 1.6.6 和厂商固件支持。它对应的是 Wi-Fi STA 并发，也就是互传时仍能保持原来的 Wi-Fi 连接。把这个版本号当成所有 AirDrop 互传的最低要求，会把两个问题混在一起。就算我接受传照片时暂时断开路由器，也得先解决两台手机的直连。

## 鸿蒙 SDK 里能找到什么

我在 DevEco Studio 自带的 SDK 里搜到了这个名字。

```c
NL80211_CMD_REMAIN_ON_CHANNEL
```

光看名字，似乎可以让网卡在指定的无线信道上停留一会儿。

再看一眼搜索结果的路径，文件在 `linux/nl80211.h`。它是 Linux 无线子系统里表示命令的枚举值。有了它，编译器知道我写的是什么。至于系统让不让我发这条命令、网卡接不接受，头文件都回答不了。

我用的是 HarmonyOS SDK 26.0.0.105（API 26）。把 HMS 和 OpenHarmony 的 ArkTS 声明、Native 头文件一起扫了一遍，共 3,161 个文件。先搜已知的蓝牙广播、mDNS 服务注册和 Wi-Fi P2P 连接接口，确认这些都能搜到。再看最感兴趣的几组结果。

| 检索内容 | 命中行数 | 点进去看到的内容 |
| --- | ---: | --- |
| 管理帧 | 1 | 注册帧的命令别名 |
| 信道与时序 | 4 | 驻留、取消驻留和时长常量 |
| 原始帧与监听 | 2 | 两份头文件里同一个 Radiotap 类型编号 |

有同版本 SDK 的话，可以在 Mac 上用下面的命令复查信道相关的 4 行。

```sh
cd /Applications/DevEco-Studio.app/Contents/sdk/default
cd openharmony/native/sysroot/usr/include
grep -n 'REMAIN_ON_CHANNEL' linux/nl80211.h
```

我又把几组最像能用上的接口单独翻了一遍。下面列出的是 SDK 声明能说明的范围，设备支持情况和授权结果还有待实测。

| 想完成的动作 | API 26 里能找到什么 | 还缺哪一步 |
| --- | --- | --- |
| 唤醒附近设备 | BLE 扫描和广播 | 广播内容和时机能否让苹果设备响应 |
| 发布接收服务 | mDNS 本地服务注册 | 能否在苹果设备使用的接口上发布并响应 |
| 建立无线直连 | Wi-Fi P2P 发现、建组、连接 | 苹果系统是否会通过这种方式加入 |
| 控制无线网卡 | Native WLAN 可查开关、地址和连接信息 | 没找到定时切换信道及双向收发所需无线帧的组合 |

举个具体的例子。`@ohos.wifiManager.d.ts` 里有 `p2pConnect(config: WifiP2PConfig)`，它接收的是 Wi-Fi P2P 连接配置。Wonder 的调度请求里有信道列表、目标切换时间和驻留时长。拿到前一个函数的调用权限，仍然不知道怎么把后一份时间表交给网卡。

还有一条看起来挺近的路。iOS 26 开始支持 Wi-Fi Aware，OpenHarmony 的[驱动接口](https://github.com/openharmony/drivers_interface/blob/74caef74888bc73eecd3719e59f09b7e4b4e9d6f/wlan/chip/v3_0/IChipIface.idl#L370-L503)里也有它的另一个名字 NAN。不过，苹果在 [TN3111](https://developer.apple.com/documentation/technotes/tn3111-ios-wifi-api-overview) 里把 Wi-Fi Aware 和自家的点对点 Wi-Fi 分开列了。即便两边的 App 可以用同一套标准通信，我还得确认 iPhone 系统的「隔空投送」会主动来连。到目前为止，我没找到这一步的公开验证记录。

## 再往下追，驱动、系统服务和应用各能做什么

### 驱动有没有实现

在 OpenHarmony 里搜 `SendActionFrame`，倒真能找到[发送和接收 Wi-Fi 管理帧的接口](https://github.com/openharmony/drivers_interface/blob/74caef74888bc73eecd3719e59f09b7e4b4e9d6f/wlan/chip/v3_0/IChipIface.idl#L312-L339)。有意思的是，顺着同一个函数名往下找，能看到两种结果。

[Netlink 后端](https://github.com/openharmony/drivers_peripheral/blob/448a669f3555f90d042e3f7dd02972a9478381da/wlan/client/src/netlink/netlink_cmd_adapter.c#L3386-L3468)会准备消息、提交发送请求。[SBuf 后端](https://github.com/openharmony/drivers_peripheral/blob/448a669f3555f90d042e3f7dd02972a9478381da/wlan/client/src/sbuf/sbuf_cmd_adapter.c#L1156-L1171)则把参数挨个标成未使用，最后直接返回 `RET_CODE_NOT_SUPPORT`。

这里有两个独立的问题。某个型号选用了哪套实现？即使能调用 `SendActionFrame`，系统会把承载 IP 数据的帧也交给我吗？前面的 Wonder 源码已经说明，后一个问题需要单独寻找证据。

### 谁能调系统服务

[软总线的 P2P 适配器](https://github.com/openharmony/communication_dsoftbus/blob/0e0c18c4a10b8fe2410d2097c38fd9f7a6ab8132/core/connection/wifi_direct_cpp/adapter/p2p_adapter.cpp#L235-L250) 有个看起来很有用的操作。它询问 Wi-Fi 服务推荐的中心频率，再把结果转成信道号。

[Wi-Fi 服务里的 Hid2dGetRecommendChannel](https://github.com/openharmony/communication_wifi/blob/bfcd15f43dcece5944c43e638d7dc9b16d9e5125/wifi/services/wifi_standard/wifi_framework/wifi_manage/wifi_p2p_sa/wifi_p2p_service_impl.cpp#L1302-L1315) 一进来就检查调用者是不是软总线服务的 UID，然后还要检查进程身份。在普通 App 里写一段 C++，调用者的 UID 也不会跟着变。

### 用 Native 库直接调驱动呢

我沿着 OpenHarmony 的 SELinux 策略查了两条路。

1. **自己打开底层套接字。** [应用域定义](https://github.com/openharmony/security_selinux_adapter/blob/b8cc1cb5ab75f246b7ec0d8a5ef047b7c69e8c65/sepolicy/base/public/hap_domain.te#L17-L22) 把普通 HAP 和调试 HAP 都归到 `normal_hap_attr`。[对应的策略](https://github.com/openharmony/security_selinux_adapter/blob/b8cc1cb5ab75f246b7ec0d8a5ef047b7c69e8c65/sepolicy/base/public/normal_hap.te#L15-L22) 把 `packet_socket` 和 `netlink_generic_socket` 列在 `neverallow` 约束里。这也解释了前面那个 Linux 命令编号为什么帮不上忙。
2. **向系统获取 WLAN 驱动服务。** [服务类型定义](https://github.com/openharmony/security_selinux_adapter/blob/b8cc1cb5ab75f246b7ec0d8a5ef047b7c69e8c65/sepolicy/ohos_policy/drivers/adapter/public/hdf_service.te#L73-L78) 把 WLAN 接口放在 [HAP 获取受限的服务集合](https://github.com/openharmony/security_selinux_adapter/blob/b8cc1cb5ab75f246b7ec0d8a5ef047b7c69e8c65/sepolicy/ohos_policy/drivers/adapter/public/hdfdomain.te#L39) 里。再看 [Wi-Fi 系统服务自己的规则](https://github.com/openharmony/security_selinux_adapter/blob/b8cc1cb5ab75f246b7ec0d8a5ef047b7c69e8c65/sepolicy/ohos_policy/communication/wifi/system/wifi_manager_service.te#L121)，却能找到明确的获取许可。

同一段 Rust 代码，放进普通应用进程里，仍然受这个进程的身份约束。系统服务可以做的事，要有一条允许第三方应用使用的调用路径，才算是 App 能用的能力。

这几份源码是 OpenHarmony 不同仓库的公开快照，不能据此断言某台零售版华为手机选了哪个驱动、采用了完全相同的策略，或者硬件一定做不到。**目前最值得向厂商确认的，是有没有系统服务可以代建兼容链路，向普通 HAP 返回一个能收发数据的网络接口。** 如果有，我接下来想看的就是 Kit 名称、权限等级、最低版本和支持机型。

## 能不能先用 Mac 模拟接收端

我想先放宽一个条件，让两台设备连上同一个路由器。假如 iPhone 的系统分享面板愿意通过普通局域网使用一个兼容的接收服务，至少能先做一个「在家里能用」的版本。

这个实验有个陷阱。Mac 自己就支持 AirDrop，即使两台设备都连着家里的路由器，照片也可能从另一条直连链路传过来。光看 Mac 上多了一张照片，判断不了实验有没有成功。

我会准备一份内容固定的小文件，优先用「文件」App 发，避免照片导出时发生格式转换。再用同一台 iPhone 和 Mac 做三轮对照。

| 轮次 | 怎么设 | 这轮能说明什么 |
| --- | --- | --- |
| A · 原生基线 | 系统隔空投送互传一次 | 确认可见性、设备状态和测试文件正常 |
| B · 实验接收 | 区分系统接收端和实验服务，后者只绑定普通局域网接口 | 检查实验进程是否在该接口收到请求和完整文件 |
| C · 撤掉服务 | 保持网络不变，停止实验服务，等发现缓存失效再试 | 排除误选系统接收端或命中旧列表项 |

第二轮里，我会把服务名、实际接收连接的本地地址、接口、请求阶段和文件摘要记在一起。只看到 mDNS 查询，说明发现流量到了。看到 `/Ask`，说明对端已经发起文件协商。只有上传连接确实从局域网进来，实验进程写出的文件和原件长度、SHA-256 都相同，才算在这个方向上通过。

如果服务从头到尾没出现，也不能立刻断言 iPhone 拒绝局域网。先用另一个局域网客户端检查服务能否被发现、端口能否连接，再排查广播和握手兼容性。否则连实验程序自己有没有正常工作都不清楚。

这组实验还没做。即使通过，也只验证了这一版 iOS 在同一局域网内向实验程序发送文件。反向发送要另测，Mac 上的程序还要换成普通签名的鸿蒙应用再测。

## 什么结果会让我继续做

对最初那个站在路边传合照的需求，我会把第一版原型缩到只剩一个按钮和一行结果。让两台手机离开共同热点，按下按钮，确认普通 HAP 能通过受支持的接口和苹果设备双向交换一小段数据，并确认它走的就是直连链路。

能做到这一步，我才会把时间花在 `/Discover`、`/Ask` 和 `/Upload` 上，再去测双向传文件、拒收、取消和重试。要是连这一小段数据都没法发出去，把整个分享面板写完也没用。
